import Anthropic from '@anthropic-ai/sdk'
import type { ModelConfig, Settings } from '../types'
import { useStore } from '../store'

export class AiError extends Error {
  detail: string
  constructor(message: string, detail: string) {
    super(message)
    this.detail = detail
  }
}

function resolveModel(modelId?: string): { model: ModelConfig; settings: Settings } {
  const { settings } = useStore.getState()
  const model =
    settings.models.find((m) => m.id === (modelId ?? settings.defaultModelId)) ??
    settings.models[0]
  return { model, settings }
}

function requireKey(settings: Settings, model: ModelConfig): string {
  const key = settings.apiKeys[model.provider]
  if (!key) {
    throw new AiError(
      `${model.label} 모델의 API 키가 설정되지 않았습니다.`,
      `설정 화면에서 ${model.provider} API 키를 추가하세요.`,
    )
  }
  return key
}

export async function callModel(
  system: string,
  user: string,
  modelId?: string,
): Promise<string> {
  const { model, settings } = resolveModel(modelId)
  const key = requireKey(settings, model)

  try {
    let text: string | undefined
    switch (model.provider) {
      case 'anthropic':
        text = await callAnthropic(key, model.apiModel, system, user)
        break
      case 'gemini':
        text = await callGemini(key, model.apiModel, system, user)
        break
      case 'openai':
        text = await callOpenAiCompatible(
          'https://api.openai.com/v1/chat/completions',
          key, model.apiModel, system, user,
        )
        break
      case 'openrouter':
        text = await callOpenAiCompatible(
          'https://openrouter.ai/api/v1/chat/completions',
          key, model.apiModel, system, user,
        )
        break
    }
    if (!text) {
      throw new AiError('AI 응답을 받지 못했습니다.', '응답 본문이 비어 있습니다.')
    }
    return text
  } catch (e) {
    if (e instanceof AiError) throw e
    const detail = e instanceof Error ? e.message : String(e)
    throw new AiError('AI 응답을 받지 못했습니다.', detail)
  }
}

async function callAnthropic(
  apiKey: string, apiModel: string, system: string, user: string,
): Promise<string> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
  const response = await client.messages.create({
    model: apiModel,
    max_tokens: 16000,
    system,
    messages: [{ role: 'user', content: user }],
  })
  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
}

async function callGemini(
  apiKey: string, apiModel: string, system: string, user: string,
): Promise<string | undefined> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${apiModel}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
      }),
    },
  )
  if (!res.ok) {
    throw new AiError('AI 응답을 받지 못했습니다.', `Gemini API 오류 (${res.status}): ${await res.text()}`)
  }
  const data = await res.json()
  return data.candidates?.[0]?.content?.parts
    ?.map((p: { text?: string }) => p.text ?? '')
    .join('')
}

async function callOpenAiCompatible(
  endpoint: string, apiKey: string, apiModel: string, system: string, user: string,
): Promise<string | undefined> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: apiModel,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  })
  if (!res.ok) {
    throw new AiError('AI 응답을 받지 못했습니다.', `API 오류 (${res.status}): ${await res.text()}`)
  }
  const data = await res.json()
  return data.choices?.[0]?.message?.content as string | undefined
}

export function extractJson<T>(text: string): T {
  const cleaned = text.replace(/```(?:json)?/g, '').trim()
  const start = Math.min(
    ...['{', '['].map((c) => cleaned.indexOf(c)).filter((i) => i >= 0),
  )
  if (!Number.isFinite(start)) {
    throw new AiError('AI 응답을 해석하지 못했습니다.', `JSON을 찾을 수 없습니다: ${text.slice(0, 200)}`)
  }
  const open = cleaned[start]
  const close = open === '{' ? '}' : ']'
  const end = cleaned.lastIndexOf(close)
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as T
  } catch (e) {
    throw new AiError('AI 응답을 해석하지 못했습니다.', `JSON 파싱 오류: ${String(e)}`)
  }
}
