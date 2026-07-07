import { useState } from 'react'
import { IconCheck, IconEdit, IconTrash } from '../components/icons'
import { useStore } from '../lib/store'
import type { StyleRule } from '../lib/types'

export function StylePage() {
  const styleRules = useStore((s) => s.styleRules)
  const addStyleRule = useStore((s) => s.addStyleRule)
  const [draft, setDraft] = useState('')

  const active = styleRules.filter((r) => r.enabled)
  const off = styleRules.filter((r) => !r.enabled)

  return (
    <div className="page style-page">
      <header className="page-header">
        <h1 className="page-title">작성 스타일</h1>
      </header>
      <p className="page-sub">
        전역 지침은 모든 프로젝트에 기본 적용됩니다. 문항을 완료할 때 발견한 수정 패턴도 여기에
        쌓입니다.
      </p>

      <form
        className="style-add"
        onSubmit={(e) => {
          e.preventDefault()
          if (draft.trim()) {
            addStyleRule(draft.trim())
            setDraft('')
          }
        }}
      >
        <input
          type="text"
          placeholder="새 지침 (예: 문장은 짧고 담백하게)"
          aria-label="새 지침"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="btn secondary" disabled={!draft.trim()}>
          추가
        </button>
      </form>

      <section className="style-section">
        <h2 className="caption-label">사용 중</h2>
        {active.length ? (
          active.map((r) => <RuleRow key={r.id} rule={r} />)
        ) : (
          <p className="muted">사용 중인 지침이 없습니다.</p>
        )}
      </section>

      {!!off.length && (
        <section className="style-section">
          <h2 className="caption-label">꺼짐</h2>
          {off.map((r) => (
            <RuleRow key={r.id} rule={r} />
          ))}
        </section>
      )}
    </div>
  )
}

function RuleRow({ rule }: { rule: StyleRule }) {
  const updateStyleRule = useStore((s) => s.updateStyleRule)
  const deleteStyleRule = useStore((s) => s.deleteStyleRule)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(rule.text)

  return (
    <div className={`rule-row${rule.enabled ? '' : ' off'}`}>
      {editing ? (
        <form
          className="rule-edit"
          onSubmit={(e) => {
            e.preventDefault()
            updateStyleRule(rule.id, { text: draft })
            setEditing(false)
          }}
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="지침 수정"
            autoFocus
          />
          <button type="submit" className="btn primary small">
            저장
          </button>
        </form>
      ) : (
        <span className="rule-text">{rule.text}</span>
      )}
      <div className="rule-actions">
        <button
          type="button"
          className="icon-btn"
          title="수정"
          onClick={() => {
            setDraft(rule.text)
            setEditing((v) => !v)
          }}
        >
          <IconEdit />
        </button>
        <button
          type="button"
          className="icon-btn"
          title={rule.enabled ? '끄기' : '켜기'}
          onClick={() => updateStyleRule(rule.id, { enabled: !rule.enabled })}
        >
          <IconCheck style={{ opacity: rule.enabled ? 1 : 0.35 }} />
        </button>
        <button
          type="button"
          className="icon-btn"
          title="삭제"
          onClick={() => deleteStyleRule(rule.id)}
        >
          <IconTrash />
        </button>
      </div>
    </div>
  )
}
