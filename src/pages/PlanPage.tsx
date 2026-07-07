import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../lib/store'
import { relativeTime } from '../lib/util'

export function PlanPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const project = useStore((s) => s.projects.find((p) => p.id === id))
  const materials = useStore((s) => s.materials)
  const updateProject = useStore((s) => s.updateProject)
  const updatePrompt = useStore((s) => s.updatePrompt)
  const [panelOpen, setPanelOpen] = useState(false)

  if (!project) return null
  const prompt = project.prompts[project.planIndex]
  if (!prompt) return null

  const planMaterials = materials.filter((m) => prompt.plan?.materialIds.includes(m.id))
  const recommended = (prompt.recommendations ?? []).filter(
    (r) => !prompt.plan?.materialIds.includes(r.materialId),
  )
  const others = materials.filter(
    (m) =>
      !prompt.plan?.materialIds.includes(m.id) &&
      !recommended.some((r) => r.materialId === m.id),
  )

  const approve = () => {
    updatePrompt(project.id, prompt.id, {
      plan: { ...prompt.plan!, approved: true },
      status: 'planned',
    })
    setPanelOpen(false)
    if (project.planIndex + 1 < project.prompts.length) {
      updateProject(project.id, { planIndex: project.planIndex + 1 })
    } else {
      updateProject(project.id, {
        status: 'writing',
        activePromptId: project.prompts[0].id,
      })
      navigate(`/project/${project.id}/write`)
    }
  }

  const toggleMaterial = (materialId: string) => {
    const ids = prompt.plan!.materialIds
    const next = ids.includes(materialId)
      ? ids.filter((x) => x !== materialId)
      : [...ids, materialId]
    updatePrompt(project.id, prompt.id, { plan: { ...prompt.plan!, materialIds: next } })
  }

  return (
    <div className="page plan-page">
      <header className="page-header">
        <div>
          <h1 className="page-title">작성 계획</h1>
          <p className="page-sub">AI가 각 문항에 어울리는 소재를 배치했습니다. 한 문항씩 확인하세요.</p>
        </div>
        <div className="plan-tabs" role="tablist" aria-label="문항 진행">
          {project.prompts.map((p, i) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={i === project.planIndex}
              className={`plan-tab${i === project.planIndex ? ' on' : ''}${p.plan?.approved ? ' done' : ''}`}
              onClick={() => updateProject(project.id, { planIndex: i })}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </header>

      <div className="plan-card">
        <h2 className="section-title">
          {prompt.number}. {prompt.title}
        </h2>
        <p className="plan-original">{prompt.originalText}</p>

        <div className="plan-section">
          <h3 className="caption-label">사용할 소재</h3>
          {planMaterials.length ? (
            <ul className="plan-materials">
              {planMaterials.map((m) => (
                <li key={m.id}>
                  <span className="material-title">{m.title}</span>
                  <span className="material-summary">{m.summary}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">배치된 소재가 없습니다. 소재 없이도 초안을 만들 수 있습니다.</p>
          )}
        </div>

        <div className="plan-section">
          <h3 className="caption-label">글의 방향</h3>
          <p>{prompt.plan?.direction || '-'}</p>
        </div>

        {!!prompt.plan?.missing.length && (
          <div className="plan-section">
            <h3 className="caption-label">부족한 정보</h3>
            <ul className="missing-list">
              {prompt.plan.missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="plan-actions">
          <button type="button" className="btn secondary" onClick={() => setPanelOpen(true)}>
            소재 바꾸기
          </button>
          <button type="button" className="btn primary" onClick={approve}>
            이대로 사용
          </button>
        </div>
      </div>

      {panelOpen && (
        <>
          <div className="scrim" onClick={() => setPanelOpen(false)} />
          <aside className="slide-panel" aria-label="소재 바꾸기">
            <header className="slide-panel-header">
              <h2 className="section-title">소재 바꾸기</h2>
              <button type="button" className="btn ghost" onClick={() => setPanelOpen(false)}>
                닫기
              </button>
            </header>

            <h3 className="caption-label">선택된 소재</h3>
            {planMaterials.map((m) => (
              <MaterialOption
                key={m.id}
                title={m.title}
                reason={prompt.recommendations?.find((r) => r.materialId === m.id)?.reason}
                usage={m.usage}
                selected
                onToggle={() => toggleMaterial(m.id)}
              />
            ))}
            {!planMaterials.length && <p className="muted">선택된 소재가 없습니다.</p>}

            {!!recommended.length && (
              <>
                <h3 className="caption-label">추천 소재</h3>
                {recommended.map((r) => {
                  const m = materials.find((x) => x.id === r.materialId)
                  if (!m) return null
                  return (
                    <MaterialOption
                      key={m.id}
                      title={m.title}
                      reason={r.reason}
                      usage={m.usage}
                      onToggle={() => toggleMaterial(m.id)}
                    />
                  )
                })}
              </>
            )}

            {!!others.length && (
              <>
                <h3 className="caption-label">기타 소재</h3>
                {others.map((m) => (
                  <MaterialOption
                    key={m.id}
                    title={m.title}
                    reason={m.summary}
                    usage={m.usage}
                    onToggle={() => toggleMaterial(m.id)}
                  />
                ))}
              </>
            )}
          </aside>
        </>
      )}
    </div>
  )
}

function MaterialOption({
  title,
  reason,
  usage,
  selected,
  onToggle,
}: {
  title: string
  reason?: string
  usage: { projectName: string; promptTitle: string; usedAt: number }[]
  selected?: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      className={`material-option${selected ? ' selected' : ''}`}
      onClick={onToggle}
    >
      <span className="material-title">{title}</span>
      {reason && <span className="material-summary">{reason}</span>}
      {!!usage.length && (
        <span className="material-usage">
          {usage[0].projectName} · {usage[0].promptTitle}에서 사용 · {relativeTime(usage[0].usedAt)}
        </span>
      )}
    </button>
  )
}
