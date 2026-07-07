import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { loadApiKeys, removeApiKey, saveApiKey } from './secrets'
import type {
  Category,
  Material,
  Project,
  PromptItem,
  ProviderId,
  Settings,
  StyleRule,
} from './types'
import { uid } from './util'

export const DEFAULT_MODELS = [
  { id: 'gemini-flash', label: 'Gemini 3.5 Flash', provider: 'gemini', apiModel: 'gemini-3.5-flash' },
  { id: 'gpt-mini', label: 'GPT-5.4 mini', provider: 'openai', apiModel: 'gpt-5.4-mini' },
  { id: 'claude-opus', label: 'Claude Opus 4.6', provider: 'anthropic', apiModel: 'claude-opus-4-6' },
  { id: 'glm', label: 'GLM 5.2', provider: 'openrouter', apiModel: 'z-ai/glm-5.2' },
] satisfies Settings['models']

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'experience', name: '내 경험' },
  { id: 'profile', name: '내 이력/스펙' },
  { id: 'essay', name: '예전 자소서 문장' },
  { id: 'tip', name: '작성 팁/원칙' },
  { id: 'company', name: '회사/직무 자료' },
]

interface AppState {
  settings: Settings
  projects: Project[]
  materials: Material[]
  categories: Category[]
  styleRules: StyleRule[]

  updateSettings: (patch: Partial<Settings>) => void
  setApiKey: (provider: ProviderId, key: string | undefined) => Promise<void>
  hydrateApiKeys: () => Promise<void>

  createProject: () => Project
  updateProject: (id: string, patch: Partial<Project>) => void
  deleteProject: (id: string) => void
  duplicateProject: (id: string) => void
  updatePrompt: (projectId: string, promptId: string, patch: Partial<PromptItem>) => void

  addMaterial: (m: Omit<Material, 'id' | 'createdAt' | 'usage'>) => Material
  addMaterials: (list: Material[]) => void
  updateMaterial: (id: string, patch: Partial<Material>) => void
  deleteMaterial: (id: string) => void
  addCategory: (name: string) => void
  renameCategory: (id: string, name: string) => void
  deleteCategory: (id: string) => void

  addStyleRule: (text: string, projectId?: string) => void
  updateStyleRule: (id: string, patch: Partial<StyleRule>) => void
  deleteStyleRule: (id: string) => void
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      settings: { apiKeys: {}, defaultModelId: 'gemini-flash', models: DEFAULT_MODELS },
      projects: [],
      materials: [],
      categories: DEFAULT_CATEGORIES,
      styleRules: [],

      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),
      setApiKey: async (provider, key) => {
        // 실제 저장은 OS Keychain(데스크톱) 또는 sessionStorage(브라우저).
        // 저장이 성공한 뒤에만 화면 상태에 반영한다. 실패 시 예외를 전파해
        // 호출부가 저장 실패를 알리도록 한다.
        if (key) await saveApiKey(provider, key)
        else await removeApiKey(provider)
        set((s) => ({
          settings: { ...s.settings, apiKeys: { ...s.settings.apiKeys, [provider]: key } },
        }))
      },
      hydrateApiKeys: async () => {
        const apiKeys = await loadApiKeys()
        set((s) => ({ settings: { ...s.settings, apiKeys } }))
      },

      createProject: () => {
        const project: Project = {
          id: uid(),
          company: '',
          role: '',
          status: 'input',
          onboardingStep: 0,
          rawPrompts: '',
          rawMaterials: '',
          prompts: [],
          planIndex: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }
        set((s) => ({ projects: [project, ...s.projects] }))
        return project
      },
      updateProject: (id, patch) =>
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p,
          ),
        })),
      deleteProject: (id) =>
        set((s) => ({ projects: s.projects.filter((p) => p.id !== id) })),
      duplicateProject: (id) => {
        const src = get().projects.find((p) => p.id === id)
        if (!src) return
        const copy: Project = {
          ...structuredClone(src),
          id: uid(),
          company: `${src.company} 사본`,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }
        set((s) => ({ projects: [copy, ...s.projects] }))
      },
      updatePrompt: (projectId, promptId, patch) =>
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  updatedAt: Date.now(),
                  prompts: p.prompts.map((q) => (q.id === promptId ? { ...q, ...patch } : q)),
                }
              : p,
          ),
        })),

      addMaterial: (m) => {
        const material: Material = { ...m, id: uid(), usage: [], createdAt: Date.now() }
        set((s) => ({ materials: [material, ...s.materials] }))
        return material
      },
      addMaterials: (list) => set((s) => ({ materials: [...list, ...s.materials] })),
      updateMaterial: (id, patch) =>
        set((s) => ({
          materials: s.materials.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        })),
      deleteMaterial: (id) =>
        set((s) => ({ materials: s.materials.filter((m) => m.id !== id) })),
      addCategory: (name) =>
        set((s) => ({ categories: [...s.categories, { id: uid(), name }] })),
      renameCategory: (id, name) =>
        set((s) => ({
          categories: s.categories.map((c) => (c.id === id ? { ...c, name } : c)),
        })),
      deleteCategory: (id) =>
        set((s) => ({ categories: s.categories.filter((c) => c.id !== id) })),

      addStyleRule: (text, projectId) =>
        set((s) => ({
          styleRules: [
            ...s.styleRules,
            { id: uid(), text, enabled: true, projectId, createdAt: Date.now() },
          ],
        })),
      updateStyleRule: (id, patch) =>
        set((s) => ({
          styleRules: s.styleRules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        })),
      deleteStyleRule: (id) =>
        set((s) => ({ styleRules: s.styleRules.filter((r) => r.id !== id) })),
    }),
    {
      name: 'jasoso',
      // API 키(settings.apiKeys)는 localStorage에 저장하지 않는다.
      // 키는 Keychain/sessionStorage에서 hydrateApiKeys로 별도 주입한다.
      partialize: (s) => ({
        settings: { ...s.settings, apiKeys: {} },
        projects: s.projects,
        materials: s.materials,
        categories: s.categories,
        styleRules: s.styleRules,
      }),
    },
  ),
)

export function activeStyleRules(projectId?: string): StyleRule[] {
  const { styleRules } = useStore.getState()
  return styleRules.filter(
    (r) => r.enabled && (!r.projectId || r.projectId === projectId),
  )
}
