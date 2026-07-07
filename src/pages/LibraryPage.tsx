import { useState } from 'react'
import { Menu } from '../components/Menu'
import { IconChevronDown, IconChevronRight, IconMore, IconPlus } from '../components/icons'
import { useStore } from '../lib/store'
import { relativeTime } from '../lib/util'

export function LibraryPage() {
  const materials = useStore((s) => s.materials)
  const categories = useStore((s) => s.categories)
  const addMaterial = useStore((s) => s.addMaterial)
  const updateMaterial = useStore((s) => s.updateMaterial)
  const deleteMaterial = useStore((s) => s.deleteMaterial)
  const addCategory = useStore((s) => s.addCategory)
  const renameCategory = useStore((s) => s.renameCategory)
  const deleteCategory = useStore((s) => s.deleteCategory)

  const [categoryId, setCategoryId] = useState<string>(categories[0]?.id ?? '')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editDraft, setEditDraft] = useState('')

  const list = materials.filter((m) => m.categoryId === categoryId)
  const selected = materials.find((m) => m.id === selectedId)

  const createMaterial = () => {
    const title = window.prompt('소재 제목')
    if (!title) return
    const m = addMaterial({ categoryId, title, content: '' })
    setSelectedId(m.id)
    setEditing(true)
    setEditDraft('')
  }

  return (
    <div className="library-page">
      <aside className="library-cats" aria-label="카테고리">
        <div className="library-cats-header">
          <h1 className="section-title">소재 보관함</h1>
          <button
            type="button"
            className="icon-btn"
            title="카테고리 추가"
            onClick={() => {
              const name = window.prompt('카테고리 이름')
              if (name) addCategory(name)
            }}
          >
            <IconPlus />
          </button>
        </div>
        {categories.map((c) => (
          <div key={c.id} className={`cat-row${c.id === categoryId ? ' selected' : ''}`}>
            <button
              type="button"
              className="cat-btn"
              onClick={() => {
                setCategoryId(c.id)
                setSelectedId(null)
              }}
            >
              {c.name}
              <span className="caption">{materials.filter((m) => m.categoryId === c.id).length}</span>
            </button>
            <Menu
              trigger={<IconMore />}
              items={[
                {
                  label: '이름 변경',
                  onClick: () => {
                    const name = window.prompt('카테고리 이름', c.name)
                    if (name) renameCategory(c.id, name)
                  },
                },
                {
                  label: '삭제',
                  danger: true,
                  onClick: () => {
                    if (materials.some((m) => m.categoryId === c.id)) {
                      window.alert('소재가 있는 카테고리는 삭제할 수 없습니다.')
                      return
                    }
                    if (window.confirm('카테고리를 삭제할까요?')) deleteCategory(c.id)
                  },
                },
              ]}
            />
          </div>
        ))}
      </aside>

      <section className="library-list" aria-label="소재 목록">
        <div className="library-list-header">
          <h2 className="caption-label">{categories.find((c) => c.id === categoryId)?.name}</h2>
          <button type="button" className="btn ghost small" onClick={createMaterial}>
            소재 추가
          </button>
        </div>
        {list.length ? (
          list.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`library-row${m.id === selectedId ? ' selected' : ''}`}
              onClick={() => {
                setSelectedId(m.id)
                setEditing(false)
              }}
            >
              <span className="material-title">{m.title}</span>
              <span className="material-summary">{m.summary ?? m.content.slice(0, 60)}</span>
            </button>
          ))
        ) : (
          <p className="muted library-empty">이 카테고리에 소재가 없습니다.</p>
        )}
      </section>

      <section className="library-detail" aria-label="소재 상세">
        {selected ? (
          <>
            <header className="library-detail-header">
              <h2 className="section-title">{selected.title}</h2>
              <Menu
                trigger={<IconMore />}
                items={[
                  {
                    label: '제목 변경',
                    onClick: () => {
                      const title = window.prompt('소재 제목', selected.title)
                      if (title) updateMaterial(selected.id, { title })
                    },
                  },
                  {
                    label: editing ? '편집 취소' : '원문 수정',
                    onClick: () => {
                      setEditing((v) => !v)
                      setEditDraft(selected.content)
                    },
                  },
                  {
                    label: '삭제',
                    danger: true,
                    onClick: () => {
                      if (window.confirm('소재를 삭제할까요?')) {
                        deleteMaterial(selected.id)
                        setSelectedId(null)
                      }
                    },
                  },
                ]}
              />
            </header>

            <h3 className="caption-label">원문</h3>
            {editing ? (
              <div className="material-edit">
                <textarea
                  value={editDraft}
                  onChange={(e) => setEditDraft(e.target.value)}
                  aria-label="소재 원문"
                  autoFocus
                />
                <div className="btn-group">
                  <button
                    type="button"
                    className="btn primary small"
                    onClick={() => {
                      updateMaterial(selected.id, { content: editDraft })
                      setEditing(false)
                    }}
                  >
                    저장
                  </button>
                  <button type="button" className="btn ghost small" onClick={() => setEditing(false)}>
                    취소
                  </button>
                </div>
              </div>
            ) : (
              <div className="material-content">{selected.content || '(비어 있음)'}</div>
            )}

            {selected.summary && (
              <div className="material-block">
                <button
                  type="button"
                  className="collapse-toggle"
                  onClick={() => setSummaryOpen((v) => !v)}
                >
                  {summaryOpen ? <IconChevronDown /> : <IconChevronRight />}
                  AI 정리
                </button>
                {summaryOpen && <p className="material-ai-summary">{selected.summary}</p>}
              </div>
            )}

            {!!selected.usage.length && (
              <div className="material-block">
                <h3 className="caption-label">사용 이력</h3>
                <ul className="usage-list">
                  {selected.usage.map((u, i) => (
                    <li key={i}>
                      {u.projectName} · {u.promptTitle} · {relativeTime(u.usedAt)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!!selected.missing?.length && (
              <div className="material-block">
                <h3 className="caption-label">부족한 정보</h3>
                <ul className="missing-list">
                  {selected.missing.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <p className="muted library-empty">소재를 선택하세요.</p>
        )}
      </section>
    </div>
  )
}
