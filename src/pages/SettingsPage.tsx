import { useState } from 'react'
import { SelectMenu } from '../components/Menu'
import { toast } from '../components/Toast'
import { callModel } from '../lib/ai/client'
import { isDesktop } from '../lib/secrets'
import { useStore } from '../lib/store'
import type { ProviderId } from '../lib/types'

const PROVIDERS: { id: ProviderId; label: string }[] = [
  { id: 'gemini', label: 'Gemini' },
  { id: 'openai', label: 'OpenAI' },
  { id: 'anthropic', label: 'Claude' },
  { id: 'openrouter', label: 'OpenRouter' },
]

export function SettingsPage() {
  const settings = useStore((s) => s.settings)
  const setApiKey = useStore((s) => s.setApiKey)
  const updateSettings = useStore((s) => s.updateSettings)
  const [testing, setTesting] = useState<ProviderId | null>(null)

  const askKey = async (provider: ProviderId, label: string) => {
    const key = window.prompt(`${label} API 키`)
    if (!key?.trim()) return
    try {
      await setApiKey(provider, key.trim())
      toast('저장했습니다.')
    } catch {
      toast('키를 저장하지 못했습니다.')
    }
  }

  const removeKey = async (provider: ProviderId) => {
    try {
      await setApiKey(provider, undefined)
      toast('삭제했습니다.')
    } catch {
      toast('삭제하지 못했습니다.')
    }
  }

  const testKey = async (provider: ProviderId) => {
    const model = settings.models.find((m) => m.provider === provider)
    if (!model) return
    setTesting(provider)
    try {
      await callModel('간단히 답하세요.', '연결 테스트입니다. "확인"이라고만 답하세요.', model.id)
      toast('연결을 확인했습니다.')
    } catch {
      toast('연결에 실패했습니다.')
    } finally {
      setTesting(null)
    }
  }

  return (
    <div className="page settings-page">
      <header className="page-header">
        <h1 className="page-title">설정</h1>
      </header>

      <section className="settings-section">
        <h2 className="section-title">API 키</h2>
        <p className="page-sub">
          {isDesktop
            ? '키는 macOS Keychain에 안전하게 보관됩니다.'
            : '브라우저에서는 키를 이 세션에만 임시 저장합니다. 창을 닫으면 사라집니다.'}
        </p>
        <ul className="key-list">
          {PROVIDERS.map(({ id, label }) => {
            const key = settings.apiKeys[id]
            return (
              <li key={id} className="key-row">
                <span className="key-provider">{label}</span>
                <span className={`key-status${key ? ' connected' : ''}`}>
                  {key ? `연결됨 · **** ${key.slice(-4)}` : '미설정'}
                </span>
                <span className="key-actions">
                  {key ? (
                    <>
                      <button type="button" className="btn ghost small" onClick={() => askKey(id, label)}>
                        교체
                      </button>
                      <button type="button" className="btn ghost small" onClick={() => removeKey(id)}>
                        삭제
                      </button>
                      <button
                        type="button"
                        className="btn ghost small"
                        disabled={testing === id}
                        onClick={() => testKey(id)}
                      >
                        {testing === id ? '확인 중' : '테스트'}
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn ghost small" onClick={() => askKey(id, label)}>
                      추가
                    </button>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="settings-section">
        <h2 className="section-title">기본 모델</h2>
        <SelectMenu
          value={settings.defaultModelId}
          options={settings.models.map((m) => ({ value: m.id, label: m.label }))}
          onChange={(defaultModelId) => updateSettings({ defaultModelId })}
        />
      </section>

      <section className="settings-section">
        <h2 className="section-title">모델 ID</h2>
        <p className="page-sub">각 모델이 실제로 호출할 모델 ID를 수정할 수 있습니다.</p>
        <ul className="model-list">
          {settings.models.map((m) => (
            <li key={m.id} className="model-row">
              <span className="model-label">{m.label}</span>
              <input
                type="text"
                value={m.apiModel}
                aria-label={`${m.label} 모델 ID`}
                onChange={(e) =>
                  updateSettings({
                    models: settings.models.map((x) =>
                      x.id === m.id ? { ...x, apiModel: e.target.value } : x,
                    ),
                  })
                }
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
