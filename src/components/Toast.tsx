import { useEffect, useRef, useState } from 'react'

interface ToastItem {
  id: number
  message: string
}

let counter = 0
let push: ((message: string) => void) | null = null

export function toast(message: string) {
  push?.(message)
}

export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([])
  const timers = useRef<Set<number>>(new Set())

  useEffect(() => {
    push = (message: string) => {
      const id = ++counter
      setItems((prev) => [...prev, { id, message }])
      const timer = window.setTimeout(() => {
        setItems((prev) => prev.filter((t) => t.id !== id))
        timers.current.delete(timer)
      }, 2600)
      timers.current.add(timer)
    }
    const scheduled = timers.current
    return () => {
      push = null
      scheduled.forEach((t) => window.clearTimeout(t))
      scheduled.clear()
    }
  }, [])

  return (
    <div className="toast-host" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className="toast">
          {t.message}
        </div>
      ))}
    </div>
  )
}
