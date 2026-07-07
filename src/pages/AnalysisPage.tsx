import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from '../components/Toast'
import { AiError } from '../lib/ai/client'
import { classifyMaterials, makePlans, splitPrompts } from '../lib/ai/pipeline'
import { useStore } from '../lib/store'
import type { Material, PromptItem } from '../lib/types'
import { uid } from '../lib/util'

const STEPS = ['문항 분리', '참고자료 분류', '소재 정리', '작성 계획 준비']

type StepState = 'wait' | 'run' | 'done'

export function AnalysisPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const project = useStore((s) => s.projects.find((p) => p.id === id))
  const [stepStates, setStepStates] = useState<StepState[]>(['run', 'run', 'wait', 'wait'])
  const [error, setError] = useState<AiError | null>(null)
  const [showDetail, setShowDetail] = useState(false)
  const started = useRef(false)

  useEffect(() => {
    if (!project || started.current) return
    if (project.status !== 'analyzing') {
      navigate('/', { replace: true })
      return
    }
    started.current = true
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function run() {
    const state = useStore.getState()
    const proj = state.projects.find((p) => p.id === id)
    if (!proj) return
    setError(null)
    setStepStates(['run', 'run', 'wait', 'wait'])

    try {
      const [prompts, classified] = await Promise.all([
        splitPrompts(proj.rawPrompts),
        classifyMaterials(proj.rawMaterials, state.categories),
      ])
      setStepStates(['done', 'done', 'run', 'wait'])
      // 소재는 makePlans 성공 후에만 저장한다. 그래야 계획 단계에서
      // 실패해 재시도해도 소재 보관함에 중복이 쌓이지 않는다.
      const materials: Material[] = classified.map((m) => ({
        ...m,
        id: uid(),
        usage: [],
        createdAt: Date.now(),
      }))
      setStepStates(['done', 'done', 'done', 'run'])

      const plans = await makePlans(proj, prompts, materials)
      state.addMaterials(materials)
      const promptItems: PromptItem[] = prompts.map((p, i) => {
        const plan = plans.find((pl) => pl.promptIndex === i)
        return {
          ...p,
          status: 'waiting',
          plan: plan
            ? {
                materialIds: plan.materialIds.filter((mid) =>
                  materials.some((m) => m.id === mid),
                ),
                direction: plan.direction,
                missing: plan.missing ?? [],
                approved: false,
              }
            : { materialIds: [], direction: '', missing: [], approved: false },
          recommendations: (plan?.recommendations ?? []).filter((r) =>
            materials.some((m) => m.id === r.materialId),
          ),
        }
      })
      setStepStates(['done', 'done', 'done', 'done'])

      state.updateProject(proj.id, {
        prompts: promptItems,
        status: 'planning',
        planIndex: 0,
      })
      toast('분석을 마쳤습니다.')
      navigate(`/project/${proj.id}/plan`, { replace: true })
    } catch (e) {
      setError(e instanceof AiError ? e : new AiError('AI 응답을 받지 못했습니다.', String(e)))
    }
  }

  if (!project) return null

  return (
    <div className="page analysis">
      <div className="analysis-panel">
        {error ? (
          <>
            <h1 className="page-title">{error.message}</h1>
            <div className="btn-group" style={{ marginTop: 24 }}>
              <button type="button" className="btn primary" onClick={run}>
                다시 시도
              </button>
              <button
                type="button"
                className="btn secondary"
                onClick={() => navigate('/settings')}
              >
                모델 변경
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => setShowDetail((v) => !v)}
              >
                자세히
              </button>
            </div>
            {showDetail && <pre className="error-detail">{error.detail}</pre>}
          </>
        ) : (
          <>
            <h1 className="page-title">자료를 정리하고 있습니다</h1>
            <ul className="analysis-steps">
              {STEPS.map((label, i) => (
                <li key={label} className={`analysis-step ${stepStates[i]}`}>
                  <span className="step-state">
                    {stepStates[i] === 'done' ? '완료' : stepStates[i] === 'run' ? '진행' : '대기'}
                  </span>
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
