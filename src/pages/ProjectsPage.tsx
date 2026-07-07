import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Menu } from '../components/Menu'
import { toast } from '../components/Toast'
import { IconMore, IconSearch } from '../components/icons'
import { useStore } from '../lib/store'
import type { Project } from '../lib/types'
import { exportProjectTxt, relativeTime } from '../lib/util'

const STATUS_LABEL: Record<Project['status'], string> = {
  input: '입력 중',
  analyzing: '분석 중',
  planning: '계획 확인',
  writing: '작성 중',
  done: '완료',
}

function progressOf(p: Project): number {
  if (p.status === 'done') return 100
  if (p.status === 'input' || p.status === 'analyzing') return 0
  if (!p.prompts.length) return 0
  const done = p.prompts.filter((q) => q.status === 'done').length
  return Math.round((done / p.prompts.length) * 100)
}

export function resumePath(p: Project): string {
  switch (p.status) {
    case 'input':
      return `/new?project=${p.id}`
    case 'analyzing':
      return `/project/${p.id}/analyze`
    case 'planning':
      return `/project/${p.id}/plan`
    case 'writing':
      return `/project/${p.id}/write`
    case 'done':
      return `/project/${p.id}/done`
  }
}

export function ProjectsPage() {
  const navigate = useNavigate()
  const projects = useStore((s) => s.projects)
  const createProject = useStore((s) => s.createProject)
  const deleteProject = useStore((s) => s.deleteProject)
  const duplicateProject = useStore((s) => s.duplicateProject)
  const updateProject = useStore((s) => s.updateProject)
  const [query, setQuery] = useState('')

  const filtered = projects.filter(
    (p) =>
      p.company.toLowerCase().includes(query.toLowerCase()) ||
      p.role.toLowerCase().includes(query.toLowerCase()),
  )

  const startNew = () => {
    const project = createProject()
    navigate(`/new?project=${project.id}`)
  }

  const exportProject = (p: Project) => {
    exportProjectTxt(p, '(작성 전)')
    toast('내보냈습니다.')
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1 className="page-title">프로젝트</h1>
        <div className="page-actions">
          <div className="search-field">
            <IconSearch />
            <input
              type="search"
              placeholder="검색"
              aria-label="프로젝트 검색"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button type="button" className="btn primary" onClick={startNew}>
            새 프로젝트
          </button>
        </div>
      </header>

      {projects.length === 0 ? (
        <div className="empty-state">
          <p>
            아직 프로젝트가 없습니다.
            <br />새 자소서 프로젝트를 만들어 시작하세요.
          </p>
          <button type="button" className="btn primary" onClick={startNew}>
            새 프로젝트
          </button>
        </div>
      ) : (
        <ul className="project-list">
          {filtered.map((p) => (
            <li key={p.id}>
              <div
                className="project-row"
                role="button"
                tabIndex={0}
                onClick={() => navigate(resumePath(p))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(resumePath(p))
                }}
              >
                <div className="project-main">
                  <span className="project-company">{p.company || '이름 없는 프로젝트'}</span>
                  <span className="project-role">{p.role}</span>
                </div>
                <span className={`status-label s-${p.status}`}>{STATUS_LABEL[p.status]}</span>
                <div className="progress-rail" aria-hidden="true">
                  <div className="progress-fill" style={{ width: `${progressOf(p)}%` }} />
                </div>
                <span className="project-time">{relativeTime(p.updatedAt)}</span>
                <Menu
                  trigger={<IconMore />}
                  items={[
                    {
                      label: '이름 변경',
                      onClick: () => {
                        const name = window.prompt('회사명', p.company)
                        if (name !== null) updateProject(p.id, { company: name })
                      },
                    },
                    { label: '복제', onClick: () => duplicateProject(p.id) },
                    { label: '내보내기', onClick: () => exportProject(p) },
                    {
                      label: '삭제',
                      danger: true,
                      onClick: () => {
                        if (window.confirm('프로젝트를 삭제할까요?')) deleteProject(p.id)
                      },
                    },
                  ]}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
