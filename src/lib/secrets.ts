import { invoke } from '@tauri-apps/api/core'
import type { ProviderId } from './types'

// 데스크톱(Tauri) 여부. true면 API 키를 OS Keychain에 보관하고,
// 아니면(브라우저 개발 환경) sessionStorage로 대체한다.
// sessionStorage는 탭을 닫으면 사라져 디스크에 평문이 남지 않는다.
export const isDesktop =
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

const PROVIDERS: ProviderId[] = ['gemini', 'openai', 'anthropic', 'openrouter']
const SS_PREFIX = 'jasoso.key.'

export async function loadApiKeys(): Promise<Partial<Record<ProviderId, string>>> {
  const out: Partial<Record<ProviderId, string>> = {}
  if (isDesktop) {
    const entries = await Promise.all(
      PROVIDERS.map(
        async (p) => [p, await invoke<string | null>('get_api_key', { provider: p })] as const,
      ),
    )
    for (const [p, v] of entries) if (v) out[p] = v
  } else {
    for (const p of PROVIDERS) {
      const v = sessionStorage.getItem(SS_PREFIX + p)
      if (v) out[p] = v
    }
  }
  return out
}

export async function saveApiKey(provider: ProviderId, key: string): Promise<void> {
  if (isDesktop) await invoke('set_api_key', { provider, key })
  else sessionStorage.setItem(SS_PREFIX + provider, key)
}

export async function removeApiKey(provider: ProviderId): Promise<void> {
  if (isDesktop) await invoke('delete_api_key', { provider })
  else sessionStorage.removeItem(SS_PREFIX + provider)
}
