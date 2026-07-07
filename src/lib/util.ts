export function uid(): string {
  return crypto.randomUUID()
}

export function relativeTime(ts: number): string {
  const diff = Date.now() - ts
  const min = Math.floor(diff / 60000)
  if (min < 1) return '방금'
  if (min < 60) return `${min}분 전`
  const hour = Math.floor(min / 60)
  if (hour < 24) return `${hour}시간 전`
  const day = Math.floor(hour / 24)
  if (day < 7) return `${day}일 전`
  const d = new Date(ts)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

export function charCount(text: string): number {
  return text.replace(/\r/g, '').length
}

interface ExportablePrompt {
  number: number
  title: string
  originalText: string
  content: string
}

export function promptsToText(prompts: ExportablePrompt[], placeholder = ''): string {
  return prompts
    .map((q) => `${q.number}. ${q.title}\n${q.originalText}\n\n${q.content || placeholder}`)
    .join('\n\n----------------\n\n')
}

export function exportProjectTxt(
  project: { company: string; role: string; prompts: ExportablePrompt[] },
  placeholder = '',
): void {
  const body = `${project.company} / ${project.role}\n\n${promptsToText(project.prompts, placeholder)}`
  const blob = new Blob([body], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${project.company || '자소서'}_${project.role || ''}.txt`
  a.click()
  URL.revokeObjectURL(url)
}
