import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Menu, SelectMenu } from '../components/Menu'
import { toast } from '../components/Toast'
import { IconCopy, IconMore, IconPanel, IconRedo, IconUndo } from '../components/icons'
import { AiError } from '../lib/ai/client'
import { analyzeDiff, generateDrafts, reviseText } from '../lib/ai/pipeline'
import { activeStyleRules, useStore } from '../lib/store'
import type { Project, PromptItem, PromptStatus } from '../lib/types'
import { charCount } from '../lib/util'

const STATUS_LABEL: Record<PromptStatus, string> = {
  waiting: '대기',
  planned: '계획 완료',
  writing: '작성 중',
  drafted: '초안 완료',
  done: '완료',
}

const REVISE_ACTIONS = [
  { label: '표현 정리', instruction: '표현을 다듬고 어색한 문장을 자연스럽게 정리하세요.' },
  { label: '내용 보강', instruction: '소재의 디테일을 활용해 내용을 더 구체적으로 보강하세요.' },
  { label: '분량 조정', instruction: '글자 수 제한에 맞게 분량을 조정하세요. 제한이 없다면 군더더기를 줄이세요.' },
  { label: '강점 선명화', instruction: '지원자의 강점이 더 선명하게 드러나도록 수정하세요.' },
  { label: '문항 정렬', instruction: '문항이 묻는 내용에 더 정확히 답하도록 글의 초점을 맞추세요.' },
  { label: '근거 확인', instruction: '소재 원문에 없는 내용이 있다면 소재에 근거한 내용으로 바꾸세요.' },
  { label: '누락 확인', instruction: '문항의 요구사항 중 빠진 부분이 있다면 채워 넣으세요.' },
]

const SELECTION_ACTIONS = [
  { label: '짧게', instruction: '선택된 부분을 더 짧게 줄이세요.' },
  { label: '자연스럽게', instruction: '선택된 부분을 더 자연스러운 문장으로 다듬으세요.' },
  { label: '구체화', instruction: '선택된 부분을 더 구체적으로 쓰세요.' },
  { label: '삭제', instruction: '선택된 부분을 삭제하고 앞뒤가 자연스럽게 이어지게 하세요.' },
]

export function WritePage() {
  const { id } = useParams()
  const project = useStore((s) => s.projects.find((p) => p.id === id))

  if (!project) return null
  const prompt =
    project.prompts.find((q) => q.id === project.activePromptId) ?? project.prompts[0]
  if (!prompt) return null

  return <WriteWorkspace key={prompt.id} project={project} prompt={prompt} />
}

function WriteWorkspace({ project, prompt }: { project: Project; prompt: PromptItem }) {
  const navigate = useNavigate()
  const updateProject = useStore((s) => s.updateProject)
  const updatePrompt = useStore((s) => s.updatePrompt)
  const updateMaterial = useStore((s) => s.updateMaterial)
  const addStyleRule = useStore((s) => s.addStyleRule)
  const materials = useStore((s) => s.materials)
  const settings = useStore((s) => s.settings)

  const [rightOpen, setRightOpen] = useState(true)
  const [modelId, setModelId] = useState(settings.defaultModelId)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<AiError | null>(null)
  const [showErrorDetail, setShowErrorDetail] = useState(false)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [selMenu, setSelMenu] = useState<{ x: number; y: number; text: string } | null>(null)
  const [openEvidence, setOpenEvidence] = useState<string | null>(null)
  const [answering, setAnswering] = useState<string | null>(null)
  const [answerDraft, setAnswerDraft] = useState('')
  const [showSkipped, setShowSkipped] = useState(false)
  const [diffPanel, setDiffPanel] = useState<'loading' | string[] | null>(null)
  const saveTimer = useRef<number | undefined>(undefined)
  const editorRef = useRef<HTMLTextAreaElement>(null)
  const historyRef = useRef<{ stack: string[]; index: number }>({
    stack: [prompt.content],
    index: 0,
  })
  const commitTimer = useRef<number | undefined>(undefined)
  const [, bumpHistory] = useReducer((n: number) => n + 1, 0)

  useEffect(
    () => () => {
      window.clearTimeout(saveTimer.current)
      window.clearTimeout(commitTimer.current)
    },
    [],
  )

  const selectPrompt = (promptId: string) => {
    updateProject(project.id, { activePromptId: promptId })
  }

  const applyContent = useCallback(
    (content: string) => {
      updatePrompt(project.id, prompt.id, { content })
      setSaveState('saving')
      window.clearTimeout(saveTimer.current)
      saveTimer.current = window.setTimeout(() => setSaveState('saved'), 600)
    },
    [project.id, prompt.id, updatePrompt],
  )

  const commitHistory = useCallback((value: string) => {
    const h = historyRef.current
    if (h.stack[h.index] === value) return
    const stack = h.stack.slice(0, h.index + 1)
    stack.push(value)
    while (stack.length > 100) stack.shift()
    historyRef.current = { stack, index: stack.length - 1 }
    bumpHistory()
  }, [])

  const resetHistory = useCallback((value: string) => {
    historyRef.current = { stack: [value], index: 0 }
    bumpHistory()
  }, [])

  const onEditorChange = (value: string) => {
    setSelMenu(null)
    applyContent(value)
    window.clearTimeout(commitTimer.current)
    commitTimer.current = window.setTimeout(() => commitHistory(value), 400)
  }

  const flushPendingCommit = useCallback(() => {
    window.clearTimeout(commitTimer.current)
    commitHistory(prompt.content)
  }, [prompt.content, commitHistory])

  const step = useCallback(
    (delta: number) => {
      flushPendingCommit()
      const h = historyRef.current
      const index = h.index + delta
      if (index >= 0 && index < h.stack.length) {
        historyRef.current = { stack: h.stack, index }
        applyContent(h.stack[index])
        bumpHistory()
      }
    },
    [flushPendingCommit, applyContent],
  )

  const undo = useCallback(() => step(-1), [step])
  const redo = useCallback(() => step(1), [step])

  const runAi = async (label: string, fn: () => Promise<void>) => {
    setBusy(label)
    setError(null)
    try {
      await fn()
    } catch (e) {
      setError(e instanceof AiError ? e : new AiError('AI 응답을 받지 못했습니다.', String(e)))
    } finally {
      setBusy(null)
    }
  }

  const makeDrafts = () =>
    runAi('초안을 만들고 있습니다', async () => {
      const { drafts, questions } = await generateDrafts(
        project,
        prompt,
        materials,
        activeStyleRules(project.id),
        modelId,
      )
      updatePrompt(project.id, prompt.id, {
        drafts,
        questions: prompt.questions.length ? prompt.questions : questions,
        selectedDraft: undefined,
        status: 'drafted',
      })
      toast('초안을 만들었습니다.')
    })

  const pickDraft = (index: number) => {
    const draft = prompt.drafts![index]
    updatePrompt(project.id, prompt.id, {
      selectedDraft: index,
      content: draft.content,
      draftContent: draft.content,
      evidence: draft.evidence,
      status: 'writing',
    })
    resetHistory(draft.content)
  }

  const revise = (instruction: string, selection?: string) =>
    runAi('수정하고 있습니다', async () => {
      flushPendingCommit()
      const content = await reviseText(
        prompt.content,
        instruction,
        { promptText: prompt.originalText, limit: prompt.limit, selection },
        modelId,
      )
      applyContent(content)
      commitHistory(content)
    })

  const completePrompt = () => {
    setDiffPanel('loading')
    const original = prompt.draftContent ?? ''
    analyzeDiff(original, prompt.content, modelId)
      .then((suggestions) => setDiffPanel(suggestions))
      .catch(() => setDiffPanel([]))
  }

  const finishPrompt = () => {
    updatePrompt(project.id, prompt.id, { status: 'done' })
    for (const mid of prompt.plan?.materialIds ?? []) {
      const m = materials.find((x) => x.id === mid)
      if (m) {
        updateMaterial(mid, {
          usage: [
            {
              projectId: project.id,
              projectName: project.company,
              promptTitle: prompt.title,
              usedAt: Date.now(),
            },
            ...m.usage,
          ],
        })
      }
    }
    setDiffPanel(null)
    const remaining = project.prompts.filter((q) => q.id !== prompt.id && q.status !== 'done')
    if (remaining.length) {
      updateProject(project.id, { activePromptId: remaining[0].id })
    } else {
      updateProject(project.id, { status: 'done' })
      navigate(`/project/${project.id}/done`)
    }
  }

  const copyContent = async () => {
    await navigator.clipboard.writeText(prompt.content)
    toast('복사했습니다.')
  }

  const onEditorMouseUp = () => {
    const el = editorRef.current
    if (!el) return
    const text = el.value.slice(el.selectionStart, el.selectionEnd).trim()
    if (text.length >= 2) {
      const rect = el.getBoundingClientRect()
      setSelMenu({ x: rect.left + rect.width / 2, y: rect.top - 8, text })
    } else {
      setSelMenu(null)
    }
  }

  const modelOptions = settings.models.map((m) => ({ value: m.id, label: m.label }))
  const visibleQuestions = prompt.questions.filter((q) => !q.skipped)
  const skippedQuestions = prompt.questions.filter((q) => q.skipped)
  const count = charCount(prompt.content)
  const hasSelection = prompt.selectedDraft !== undefined
  const history = historyRef.current
  const canUndo = history.index > 0 || prompt.content !== history.stack[history.index]
  const canRedo = history.index < history.stack.length - 1

  return (
    <div className="write-page">
      <aside className="prompt-list" aria-label="문항 목록">
        {project.prompts.map((q) => (
          <button
            key={q.id}
            type="button"
            className={`prompt-item${q.id === prompt.id ? ' selected' : ''}`}
            onClick={() => selectPrompt(q.id)}
          >
            <div className="prompt-item-top">
              <span className="prompt-number">{q.number}</span>
              <span className="prompt-title">{q.title}</span>
            </div>
            <div className="prompt-item-meta">
              <span className={`status-label s-${q.status}`}>{STATUS_LABEL[q.status]}</span>
              <span className="prompt-count">
                {charCount(q.content)}
                {q.limit ? ` / ${q.limit}` : ''}자
              </span>
            </div>
            <div className="progress-rail" aria-hidden="true">
              <div
                className="progress-fill"
                style={{
                  width:
                    q.status === 'done'
                      ? '100%'
                      : q.limit
                        ? `${Math.min(100, (charCount(q.content) / q.limit) * 100)}%`
                        : q.content
                          ? '50%'
                          : '0%',
                }}
              />
            </div>
          </button>
        ))}
      </aside>

      <section className="editor-area">
        <header className="editor-header">
          <div className="editor-title-group">
            <h1 className="section-title">{prompt.title}</h1>
            <p className="editor-original">
              {prompt.originalText}
              {prompt.limit ? ` (${prompt.limit}자 이내)` : ''}
            </p>
          </div>
          <div className="editor-meta">
            <span className="caption">
              {count}
              {prompt.limit ? ` / ${prompt.limit}` : ''}
            </span>
            <SelectMenu value={modelId} options={modelOptions} onChange={setModelId} />
            <span className="caption save-state">
              {saveState === 'saving' ? '저장 중' : saveState === 'saved' ? '저장됨' : ''}
            </span>
            {hasSelection && (
              <>
                <button
                  type="button"
                  className="icon-btn"
                  title="되돌리기"
                  disabled={!canUndo}
                  onClick={undo}
                >
                  <IconUndo />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  title="다시 실행"
                  disabled={!canRedo}
                  onClick={redo}
                >
                  <IconRedo />
                </button>
                <button type="button" className="icon-btn" title="복사" onClick={copyContent}>
                  <IconCopy />
                </button>
              </>
            )}
            <Menu
              trigger={<IconMore />}
              items={[
                ...(prompt.drafts && hasSelection
                  ? [
                      {
                        label: '다른 초안 보기',
                        onClick: () =>
                          updatePrompt(project.id, prompt.id, { selectedDraft: undefined }),
                      },
                    ]
                  : []),
                { label: '다시 생성', onClick: makeDrafts },
              ]}
            />
            {!rightOpen && (
              <button
                type="button"
                className="icon-btn"
                title="패널 펼치기"
                onClick={() => setRightOpen(true)}
              >
                <IconPanel />
              </button>
            )}
          </div>
        </header>

        {error && (
          <div className="inline-error">
            <p>{error.message}</p>
            <div className="btn-group">
              <button type="button" className="btn secondary small" onClick={() => setError(null)}>
                닫기
              </button>
              <button
                type="button"
                className="btn ghost small"
                onClick={() => setShowErrorDetail((v) => !v)}
              >
                자세히
              </button>
            </div>
            {showErrorDetail && <pre className="error-detail">{error.detail}</pre>}
          </div>
        )}

        {busy ? (
          <div className="editor-empty">
            <p className="muted">{busy}</p>
          </div>
        ) : !prompt.drafts ? (
          <div className="editor-empty">
            <p className="muted">이 문항의 초안을 아직 만들지 않았습니다.</p>
            <button type="button" className="btn primary" onClick={makeDrafts}>
              초안 만들기
            </button>
          </div>
        ) : !hasSelection ? (
          <div className="draft-compare">
            {prompt.drafts.map((d, i) => (
              <article key={i} className="draft-card">
                <header className="draft-card-header">
                  <DraftStrategy strategy={d.strategy} detail={d.strategyDetail} />
                  <button type="button" className="btn primary small" onClick={() => pickDraft(i)}>
                    이 초안 사용
                  </button>
                </header>
                <div className="draft-body">{d.content}</div>
              </article>
            ))}
          </div>
        ) : (
          <>
            <div className="editor-body-wrap">
              <textarea
                ref={editorRef}
                className="editor-body"
                aria-label="자소서 본문"
                value={prompt.content}
                onChange={(e) => onEditorChange(e.target.value)}
                onKeyDown={(e) => {
                  const mod = e.metaKey || e.ctrlKey
                  if (mod && e.key.toLowerCase() === 'z') {
                    e.preventDefault()
                    if (e.shiftKey) redo()
                    else undo()
                  } else if (mod && e.key.toLowerCase() === 'y') {
                    e.preventDefault()
                    redo()
                  }
                }}
                onMouseUp={onEditorMouseUp}
                onBlur={() => window.setTimeout(() => setSelMenu(null), 150)}
              />
            </div>
            <footer className="editor-footer">
              <button type="button" className="btn primary" onClick={completePrompt}>
                문항 완료
              </button>
            </footer>
          </>
        )}
      </section>

      {rightOpen && (
        <aside className="right-panel" aria-label="작업 패널">
          <div className="right-panel-head">
            <button
              type="button"
              className="icon-btn"
              title="패널 접기"
              onClick={() => setRightOpen(false)}
            >
              <IconPanel />
            </button>
          </div>
          <section className="panel-section">
            <h2 className="caption-label">수정</h2>
            <div className="revise-grid">
              {REVISE_ACTIONS.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  className="btn secondary small"
                  disabled={!hasSelection || !!busy}
                  onClick={() => revise(a.instruction)}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </section>

          <section className="panel-section">
            <h2 className="caption-label">근거</h2>
            {prompt.evidence.length ? (
              <ul className="evidence-list">
                {prompt.evidence
                  .filter((e) => !e.excluded)
                  .map((e) => (
                    <li key={e.id}>
                      <button
                        type="button"
                        className="evidence-row"
                        onClick={() => setOpenEvidence(openEvidence === e.id ? null : e.id)}
                      >
                        {e.paragraph}문단 · {e.materialTitle}
                      </button>
                      {openEvidence === e.id && (
                        <div className="evidence-popover">
                          <p className="evidence-detail">{e.detail}</p>
                          <blockquote className="evidence-quote">{e.quote}</blockquote>
                          <div className="btn-group">
                            <button
                              type="button"
                              className="btn ghost small"
                              disabled={!!busy}
                              onClick={() => {
                                updatePrompt(project.id, prompt.id, {
                                  evidence: prompt.evidence.map((x) =>
                                    x.id === e.id ? { ...x, excluded: true } : x,
                                  ),
                                })
                                setOpenEvidence(null)
                                revise(`다음 근거 내용을 본문에서 빼세요: ${e.detail} (${e.quote})`)
                              }}
                            >
                              이 근거 빼기
                            </button>
                            <button
                              type="button"
                              className="btn ghost small"
                              disabled={!!busy}
                              onClick={() => {
                                setOpenEvidence(null)
                                revise(`다음 근거 내용을 본문에 더 반영하세요: ${e.detail} (${e.quote})`)
                              }}
                            >
                              이 근거 더 반영
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="muted">초안을 선택하면 근거가 표시됩니다.</p>
            )}
          </section>

          <section className="panel-section">
            <h2 className="caption-label">보강 질문</h2>
            {visibleQuestions.length ? (
              <ul className="question-list">
                {visibleQuestions.map((q) => (
                  <li key={q.id} className="question-item">
                    <p>{q.question}</p>
                    {q.answer && <p className="question-answer">{q.answer}</p>}
                    {answering === q.id ? (
                      <div className="answer-form">
                        <textarea
                          value={answerDraft}
                          onChange={(e) => setAnswerDraft(e.target.value)}
                          aria-label="답변"
                          autoFocus
                        />
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn primary small"
                            onClick={() => {
                              updatePrompt(project.id, prompt.id, {
                                questions: prompt.questions.map((x) =>
                                  x.id === q.id ? { ...x, answer: answerDraft } : x,
                                ),
                              })
                              setAnswering(null)
                              setAnswerDraft('')
                            }}
                          >
                            저장
                          </button>
                          <button
                            type="button"
                            className="btn ghost small"
                            onClick={() => setAnswering(null)}
                          >
                            취소
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="btn-group">
                        <button
                          type="button"
                          className="btn secondary small"
                          onClick={() => {
                            setAnswering(q.id)
                            setAnswerDraft(q.answer ?? '')
                          }}
                        >
                          답변 추가
                        </button>
                        <button
                          type="button"
                          className="btn ghost small"
                          onClick={() =>
                            updatePrompt(project.id, prompt.id, {
                              questions: prompt.questions.map((x) =>
                                x.id === q.id ? { ...x, skipped: true } : x,
                              ),
                            })
                          }
                        >
                          건너뛰기
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">지금은 필요한 질문이 없습니다.</p>
            )}
            {!!skippedQuestions.length && (
              <div className="skipped-block">
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => setShowSkipped((v) => !v)}
                >
                  건너뛴 질문 {skippedQuestions.length}개
                </button>
                {showSkipped &&
                  skippedQuestions.map((q) => (
                    <p key={q.id} className="muted skipped-q">
                      {q.question}
                    </p>
                  ))}
              </div>
            )}
          </section>
        </aside>
      )}

      {selMenu && (
        <div className="selection-menu" style={{ left: selMenu.x, top: selMenu.y }}>
          {SELECTION_ACTIONS.map((a) => (
            <button
              key={a.label}
              type="button"
              className="menu-item"
              onMouseDown={(e) => {
                e.preventDefault()
                setSelMenu(null)
                revise(a.instruction, selMenu.text)
              }}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}

      {diffPanel !== null && (
        <div className="confirm-panel">
          {diffPanel === 'loading' ? (
            <p className="muted">수정 내용을 분석하고 있습니다.</p>
          ) : diffPanel.length ? (
            <>
              <p>이번 수정에서 반영할 만한 작성 스타일을 찾았습니다.</p>
              <ul className="suggestion-list">
                {diffPanel.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <div className="btn-group">
                <button
                  type="button"
                  className="btn primary small"
                  onClick={() => {
                    for (const s of diffPanel) addStyleRule(s)
                    toast('지침을 저장했습니다.')
                    finishPrompt()
                  }}
                >
                  지침으로 저장
                </button>
                <button type="button" className="btn secondary small" onClick={finishPrompt}>
                  저장 안 함
                </button>
              </div>
            </>
          ) : (
            <>
              <p>문항을 완료할까요?</p>
              <div className="btn-group">
                <button type="button" className="btn primary small" onClick={finishPrompt}>
                  완료
                </button>
                <button
                  type="button"
                  className="btn secondary small"
                  onClick={() => setDiffPanel(null)}
                >
                  취소
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function DraftStrategy({ strategy, detail }: { strategy: string; detail: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="draft-strategy">
      <button type="button" className="strategy-line" onClick={() => setOpen((v) => !v)}>
        {strategy}
      </button>
      {open && <div className="popover strategy-popover">{detail}</div>}
    </div>
  )
}
