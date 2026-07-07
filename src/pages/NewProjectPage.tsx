import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useStore } from '../lib/store'

const STEPS = ['회사와 직무', '자소서 문항', '참고자료']

export function NewProjectPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const projectId = params.get('project')
  const project = useStore((s) => s.projects.find((p) => p.id === projectId))
  const updateProject = useStore((s) => s.updateProject)

  useEffect(() => {
    if (!project) navigate('/', { replace: true })
  }, [project, navigate])

  if (!project) return null

  const step = project.onboardingStep
  const setStep = (n: number) => updateProject(project.id, { onboardingStep: n })

  const startAnalysis = () => {
    updateProject(project.id, { status: 'analyzing' })
    navigate(`/project/${project.id}/analyze`)
  }

  return (
    <div className="page onboarding">
      <div className="onboarding-progress" aria-label={`3단계 중 ${step + 1}단계`}>
        {STEPS.map((label, i) => (
          <div key={label} className={`progress-seg${i <= step ? ' on' : ''}`} title={label} />
        ))}
      </div>

      <div className="onboarding-body">
        {step === 0 && (
          <section className="onboarding-step">
            <h1 className="page-title">어디에 지원하시나요?</h1>
            <div className="field">
              <label htmlFor="company">회사명</label>
              <input
                id="company"
                type="text"
                value={project.company}
                onChange={(e) => updateProject(project.id, { company: e.target.value })}
                autoFocus
              />
            </div>
            <div className="field">
              <label htmlFor="role">지원 직무</label>
              <input
                id="role"
                type="text"
                value={project.role}
                onChange={(e) => updateProject(project.id, { role: e.target.value })}
              />
            </div>
            <div className="onboarding-actions">
              <span />
              <button
                type="button"
                className="btn primary"
                disabled={!project.company.trim() || !project.role.trim()}
                onClick={() => setStep(1)}
              >
                다음
              </button>
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="onboarding-step wide">
            <h1 className="page-title">자소서 문항을 붙여넣으세요</h1>
            <p className="page-sub">문항 전체를 한 번에 붙여넣으면 AI가 나눠서 정리합니다.</p>
            <textarea
              className="big-textarea"
              aria-label="자소서 문항"
              value={project.rawPrompts}
              onChange={(e) => updateProject(project.id, { rawPrompts: e.target.value })}
              autoFocus
            />
            <div className="onboarding-actions">
              <button type="button" className="btn ghost" onClick={() => setStep(0)}>
                이전
              </button>
              <button
                type="button"
                className="btn primary"
                disabled={!project.rawPrompts.trim()}
                onClick={() => setStep(2)}
              >
                다음
              </button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="onboarding-step wide">
            <h1 className="page-title">참고자료가 있다면 붙여넣으세요</h1>
            <p className="page-sub">
              이력서, 경험 메모, 예전 자소서, 채용공고, 회사 소개 등 무엇이든 좋습니다. 선택
              입력입니다.
            </p>
            <textarea
              className="big-textarea"
              aria-label="참고자료"
              value={project.rawMaterials}
              onChange={(e) => updateProject(project.id, { rawMaterials: e.target.value })}
              autoFocus
            />
            <div className="onboarding-actions">
              <button type="button" className="btn ghost" onClick={() => setStep(1)}>
                이전
              </button>
              <div className="btn-group">
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => {
                    updateProject(project.id, { rawMaterials: '' })
                    startAnalysis()
                  }}
                >
                  건너뛰기
                </button>
                <button type="button" className="btn primary" onClick={startAnalysis}>
                  분석 시작
                </button>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
