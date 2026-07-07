export type ProviderId = 'gemini' | 'openai' | 'anthropic' | 'openrouter'

export interface ModelConfig {
  id: string
  label: string
  provider: ProviderId
  apiModel: string
}

export interface Settings {
  apiKeys: Partial<Record<ProviderId, string>>
  defaultModelId: string
  models: ModelConfig[]
}

export interface Category {
  id: string
  name: string
}

export interface UsageRecord {
  projectId: string
  projectName: string
  promptTitle: string
  usedAt: number
}

export interface Material {
  id: string
  categoryId: string
  title: string
  content: string
  summary?: string
  missing?: string[]
  usage: UsageRecord[]
  createdAt: number
}

export interface StyleRule {
  id: string
  text: string
  enabled: boolean
  projectId?: string
  createdAt: number
}

export type PromptStatus = 'waiting' | 'planned' | 'writing' | 'drafted' | 'done'

export interface EvidenceItem {
  id: string
  paragraph: number
  materialTitle: string
  detail: string
  quote: string
  excluded?: boolean
}

export interface FollowupQuestion {
  id: string
  question: string
  answer?: string
  skipped?: boolean
}

export interface Draft {
  strategy: string
  strategyDetail: string
  content: string
  evidence: EvidenceItem[]
}

export interface PromptPlan {
  materialIds: string[]
  direction: string
  missing: string[]
  approved: boolean
}

export interface RecommendedMaterial {
  materialId: string
  reason: string
}

export interface PromptItem {
  id: string
  number: number
  title: string
  originalText: string
  limit?: number
  status: PromptStatus
  plan?: PromptPlan
  recommendations?: RecommendedMaterial[]
  drafts?: Draft[]
  selectedDraft?: number
  draftContent?: string
  content: string
  evidence: EvidenceItem[]
  questions: FollowupQuestion[]
}

export type ProjectStatus = 'input' | 'analyzing' | 'planning' | 'writing' | 'done'

export interface Project {
  id: string
  company: string
  role: string
  status: ProjectStatus
  onboardingStep: number
  rawPrompts: string
  rawMaterials: string
  prompts: PromptItem[]
  planIndex: number
  activePromptId?: string
  createdAt: number
  updatedAt: number
}
