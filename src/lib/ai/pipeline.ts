import type {
  Draft,
  EvidenceItem,
  FollowupQuestion,
  Material,
  Project,
  PromptItem,
  StyleRule,
} from '../types'
import { uid } from '../util'
import { callModel, extractJson } from './client'

const SYSTEM = `당신은 한국어 자기소개서 작성을 돕는 어시스턴트입니다.
반드시 요청된 JSON 형식만 출력합니다. JSON 외의 설명, 마크다운 코드 펜스는 출력하지 않습니다.
사용자가 붙여넣은 원문 디테일을 임의로 축약하거나 삭제하지 않습니다.
과장된 표현을 피하고 차분한 한국어를 사용합니다. 이모지를 사용하지 않습니다.`

async function askJson<T>(user: string, modelId?: string): Promise<T> {
  return extractJson<T>(await callModel(SYSTEM, user, modelId))
}

interface SplitPromptResult {
  prompts: { title: string; originalText: string; limit: number | null }[]
}

export async function splitPrompts(
  rawPrompts: string,
  modelId?: string,
): Promise<Omit<PromptItem, 'status'>[]> {
  const user = `다음은 사용자가 붙여넣은 자기소개서 문항 전체입니다. 개별 문항으로 분리하세요.

각 문항에 대해:
- title: 문항의 핵심을 담은 짧은 제목 (예: "지원동기", "협업 경험")
- originalText: 문항 원문 그대로
- limit: 글자 수 제한이 명시되어 있으면 숫자, 없으면 null

JSON 형식:
{"prompts": [{"title": "...", "originalText": "...", "limit": 700}]}

문항 원문:
${rawPrompts}`

  const result = await askJson<SplitPromptResult>(user, modelId)
  return result.prompts.map((p, i) => ({
    id: uid(),
    number: i + 1,
    title: p.title,
    originalText: p.originalText,
    limit: p.limit ?? undefined,
    content: '',
    evidence: [],
    questions: [],
  }))
}

interface ClassifyResult {
  materials: {
    category: string
    title: string
    content: string
    summary: string
    missing: string[]
  }[]
}

export async function classifyMaterials(
  rawMaterials: string,
  categories: { id: string; name: string }[],
  modelId?: string,
): Promise<Omit<Material, 'id' | 'usage' | 'createdAt'>[]> {
  if (!rawMaterials.trim()) return []
  const user = `다음은 사용자가 자유롭게 붙여넣은 참고자료입니다. 의미 단위의 소재로 나누고 분류하세요.

카테고리 후보 (category에는 id를 사용):
${categories.map((c) => `- ${c.id}: ${c.name}`).join('\n')}

각 소재에 대해:
- category: 카테고리 id
- title: 소재를 알아볼 수 있는 짧은 제목
- content: 해당 소재의 원문 그대로. 절대 축약하거나 재작성하지 마세요.
- summary: 2~3문장의 정리 (원문을 대체하지 않는 보조 라벨)
- missing: 자소서에 쓰기 위해 부족한 정보 0~2개

JSON 형식:
{"materials": [{"category": "experience", "title": "...", "content": "...", "summary": "...", "missing": ["..."]}]}

참고자료 원문:
${rawMaterials}`

  const result = await askJson<ClassifyResult>(user, modelId)
  const validIds = new Set(categories.map((c) => c.id))
  return result.materials.map((m) => ({
    categoryId: validIds.has(m.category) ? m.category : categories[0].id,
    title: m.title,
    content: m.content,
    summary: m.summary,
    missing: m.missing ?? [],
  }))
}

interface PlanResult {
  plans: {
    promptIndex: number
    materialIds: string[]
    direction: string
    missing: string[]
    recommendations: { materialId: string; reason: string }[]
  }[]
}

export async function makePlans(
  project: Pick<Project, 'company' | 'role'>,
  prompts: Omit<PromptItem, 'status'>[],
  materials: Material[],
  modelId?: string,
): Promise<PlanResult['plans']> {
  const user = `지원 정보: ${project.company} / ${project.role}

자기소개서 문항 목록:
${prompts.map((p, i) => `${i}. ${p.title}: ${p.originalText}`).join('\n')}

사용 가능한 소재 목록:
${materials.map((m) => `- id: ${m.id} / 제목: ${m.title} / 요약: ${m.summary ?? m.content.slice(0, 150)}`).join('\n') || '(소재 없음)'}

각 문항에 대한 작성 계획을 만드세요:
- promptIndex: 위 문항 목록의 번호
- materialIds: 이 문항에 사용할 소재 id 1~3개 (소재가 없으면 빈 배열)
- direction: 글의 방향 1문장
- missing: 더 좋은 글을 위해 부족한 정보 1~2개
- recommendations: 이 문항에 어울리는 다른 소재 후보와 짧은 추천 이유 (materialIds에 포함된 것 포함 0~5개)

JSON 형식:
{"plans": [{"promptIndex": 0, "materialIds": ["..."], "direction": "...", "missing": ["..."], "recommendations": [{"materialId": "...", "reason": "..."}]}]}`

  const result = await askJson<PlanResult>(user, modelId)
  return result.plans
}

interface DraftsResult {
  drafts: {
    strategy: string
    strategyDetail: string
    content: string
    evidence: { paragraph: number; materialTitle: string; detail: string; quote: string }[]
  }[]
  questions: string[]
}

export async function generateDrafts(
  project: Pick<Project, 'company' | 'role'>,
  prompt: PromptItem,
  materials: Material[],
  styleRules: StyleRule[],
  modelId?: string,
): Promise<{ drafts: Draft[]; questions: FollowupQuestion[] }> {
  const used = materials.filter((m) => prompt.plan?.materialIds.includes(m.id))
  const answered = prompt.questions.filter((q) => q.answer)
  const user = `지원 정보: ${project.company} / ${project.role}

문항: ${prompt.originalText}
${prompt.limit ? `글자 수 제한: ${prompt.limit}자 이내` : ''}
글의 방향: ${prompt.plan?.direction ?? '자유'}

사용할 소재 (원문 디테일을 우선 참고):
${used.map((m) => `[${m.title}]\n${m.content}`).join('\n\n') || '(소재 없음)'}
${answered.length ? `\n사용자가 추가로 답한 내용:\n${answered.map((q) => `Q. ${q.question}\nA. ${q.answer}`).join('\n')}` : ''}
${styleRules.length ? `\n사용자의 작성 스타일 지침 (두 초안 모두 반영):\n${styleRules.map((r) => `- ${r.text}`).join('\n')}` : ''}

전략이 다른 초안 2개를 작성하세요. 톤이 아니라 글의 전략(예: 회사 이해를 앞세운 흐름 vs 직무 적합성을 앞세운 흐름)이 달라야 합니다.

각 초안에 대해:
- strategy: 전략을 설명하는 한 줄 (예: "회사 이해를 앞세운 흐름")
- strategyDetail: 전략에 대한 2~3문장의 자세한 설명
- content: 자소서 본문${prompt.limit ? ` (${prompt.limit}자 이내)` : ''}
- evidence: 본문 문단별 근거. paragraph는 1부터 시작하는 문단 번호, materialTitle은 사용한 소재 제목, detail은 어떤 내용을 반영했는지 한 줄, quote는 반영한 소재 원문 부분

추가로 questions: 글을 더 구체화하기 위해 사용자에게 물어볼 질문 0~3개 (꼭 필요한 것만)

JSON 형식:
{"drafts": [{"strategy": "...", "strategyDetail": "...", "content": "...", "evidence": [{"paragraph": 1, "materialTitle": "...", "detail": "...", "quote": "..."}]}], "questions": ["..."]}`

  const result = await askJson<DraftsResult>(user, modelId)
  const drafts: Draft[] = result.drafts.map((d) => ({
    ...d,
    evidence: d.evidence.map((e): EvidenceItem => ({ ...e, id: uid() })),
  }))
  const questions: FollowupQuestion[] = (result.questions ?? []).map((q) => ({
    id: uid(),
    question: q,
  }))
  return { drafts, questions }
}

export async function reviseText(
  fullText: string,
  instruction: string,
  context: { promptText: string; limit?: number; selection?: string },
  modelId?: string,
): Promise<string> {
  const user = context.selection
    ? `다음 자기소개서 본문에서 선택된 부분만 수정하세요. 수정된 전체 본문을 출력합니다.

문항: ${context.promptText}
${context.limit ? `글자 수 제한: ${context.limit}자 이내` : ''}

전체 본문:
${fullText}

선택된 부분:
${context.selection}

수정 지시: ${instruction}

JSON 형식:
{"content": "수정된 전체 본문"}`
    : `다음 자기소개서 본문 전체를 수정하세요.

문항: ${context.promptText}
${context.limit ? `글자 수 제한: ${context.limit}자 이내` : ''}

본문:
${fullText}

수정 지시: ${instruction}

JSON 형식:
{"content": "수정된 전체 본문"}`

  const result = await askJson<{ content: string }>(user, modelId)
  return result.content
}

export async function analyzeDiff(
  original: string,
  edited: string,
  modelId?: string,
): Promise<string[]> {
  if (original.trim() === edited.trim()) return []
  const user = `사용자가 AI 초안을 직접 수정했습니다. 초안과 수정본을 비교해 사용자의 작성 스타일로 저장할 만한 일반적인 지침 후보를 찾으세요.

지침은 이 글에만 해당하는 내용이 아니라, 앞으로 모든 자소서에 적용할 수 있는 일반 규칙이어야 합니다.
(예: "문장을 더 짧게 나누기", "과장된 표현 줄이기", "행동을 먼저 설명하기")
의미 있는 패턴이 없으면 빈 배열을 반환하세요.

AI 초안:
${original}

사용자 수정본:
${edited}

JSON 형식:
{"suggestions": ["..."]}`

  const result = await askJson<{ suggestions: string[] }>(user, modelId)
  return (result.suggestions ?? []).slice(0, 4)
}
