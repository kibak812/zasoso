import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from '../components/Toast'
import { IconChevronDown, IconChevronRight } from '../components/icons'
import { useStore } from '../lib/store'
import { exportProjectTxt, promptsToText } from '../lib/util'

export function CompletePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const project = useStore((s) => s.projects.find((p) => p.id === id))
  const [openId, setOpenId] = useState<string | null>(null)

  if (!project) return null

  const copyAll = async () => {
    await navigator.clipboard.writeText(promptsToText(project.prompts))
    toast('복사했습니다.')
  }

  const exportFile = () => {
    exportProjectTxt(project)
    toast('내보냈습니다.')
  }

  return (
    <div className="page complete-page">
      <div className="complete-panel">
        <h1 className="page-title">자소서가 완성되었습니다.</h1>
        <p className="complete-meta">
          {project.company} / {project.role}
        </p>
        <p className="caption">{project.prompts.length}개 문항 완료</p>

        <div className="btn-group complete-actions">
          <button type="button" className="btn primary" onClick={copyAll}>
            전체 복사
          </button>
          <button type="button" className="btn secondary" onClick={exportFile}>
            내보내기
          </button>
          <button type="button" className="btn ghost" onClick={() => navigate('/')}>
            프로젝트로 돌아가기
          </button>
        </div>

        <ul className="final-list">
          {project.prompts.map((q) => (
            <li key={q.id} className="final-item">
              <button
                type="button"
                className="final-toggle"
                onClick={() => setOpenId(openId === q.id ? null : q.id)}
              >
                {openId === q.id ? <IconChevronDown /> : <IconChevronRight />}
                <span>
                  {q.number}. {q.title}
                </span>
              </button>
              {openId === q.id && <div className="final-body">{q.content}</div>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
