import { useState, useCallback, useRef } from 'react'

const TARGET_RADIUS = 80
const ITEMS = [
  { id: 'sun', emoji: '☀️', label: 'Sun' },
  { id: 'water', emoji: '💧', label: 'Water' },
  { id: 'soil', emoji: '🪴', label: 'Pot' },
] as const

export function FeedThePlantGame() {
  const [dragging, setDragging] = useState<string | null>(null)
  const [fed, setFed] = useState<Set<string>>(new Set())
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 })
  const [message, setMessage] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const targetRef = useRef<HTMLDivElement>(null)

  const allFed = fed.size === ITEMS.length

  const getContainerRect = useCallback(() => {
    return containerRef.current?.getBoundingClientRect() ?? { left: 0, top: 0 }
  }, [])

  const getTargetCenter = useCallback(() => {
    const el = targetRef.current
    if (!el) return { x: 0, y: 0 }
    const rect = el.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }, [])

  const handlePointerDown = useCallback((e: React.PointerEvent, id: string) => {
    if (fed.has(id)) return
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
    setDragging(id)
    const rect = getContainerRect()
    setDragPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }, [fed, getContainerRect])

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging) return
      const rect = getContainerRect()
      setDragPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
    },
    [dragging, getContainerRect]
  )

  const handlePointerUp = useCallback(
    (e: React.PointerEvent, id: string) => {
      if (!dragging || dragging !== id) return
      const center = getTargetCenter()
      const dist = Math.hypot(e.clientX - center.x, e.clientY - center.y)
      if (dist <= TARGET_RADIUS) {
        setFed((prev) => new Set(prev).add(id))
        setMessage('Good job!')
        setTimeout(() => setMessage(null), 1200)
      }
      setDragging(null)
    },
    [dragging, getTargetCenter]
  )

  const reset = useCallback(() => {
    setFed(new Set())
    setMessage(null)
    setDragging(null)
  }, [])

  return (
    <div className="flex flex-col items-center gap-6 max-w-md mx-auto">
      <p className="text-sm text-slate-400 text-center">Drag sun, water, and pot to the plant!</p>
      {message && (
        <div className="animate-pop text-sp-green-light font-semibold text-lg">{message}</div>
      )}
      {allFed && (
        <div className="animate-flip-in flex items-center gap-3">
          <span className="text-2xl">🎉</span>
          <span className="text-sp-green-light font-semibold">Plant is happy!</span>
          <button
            type="button"
            onClick={reset}
            className="px-4 py-2 rounded-xl bg-sp-green text-black font-semibold text-sm hover:bg-sp-green-light focus:outline-none focus-visible:ring-2 focus-visible:ring-sp-green"
          >
            Play again
          </button>
        </div>
      )}
      <div
        ref={containerRef}
        className="relative w-full aspect-square max-w-[320px] rounded-2xl border border-white/10 bg-black/30 overflow-hidden"
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDragging(null)}
        onPointerLeave={() => setDragging(null)}
      >
        {/* Plant + pot target – clearly visible */}
        <div
          ref={targetRef}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center pointer-events-none"
        >
          <span className="text-8xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]" aria-hidden>🪴</span>
          <span className="text-xs font-medium text-white/70 mt-2">Drop here</span>
        </div>
        {/* Draggable items – larger, visible background */}
        {ITEMS.map((item, i) => {
          const isFed = fed.has(item.id)
          const isDraggingThis = dragging === item.id
          const baseX = 15 + (i * 35)
          const baseY = 18
          const pos = isDraggingThis ? { x: dragPos.x, y: dragPos.y } : isFed ? { x: 0, y: 0 } : null
          if (isFed) return null
          return (
            <div
              key={item.id}
              className="absolute flex items-center justify-center w-16 h-16 rounded-xl border border-white/20 bg-white/10 cursor-grab active:cursor-grabbing select-none touch-none text-5xl"
              style={
                pos
                  ? {
                      left: pos.x,
                      top: pos.y,
                      transform: 'translate(-50%, -50%)',
                      zIndex: isDraggingThis ? 20 : 1,
                    }
                  : {
                      left: `${baseX}%`,
                      top: `${baseY}%`,
                      transform: 'translate(-50%, -50%)',
                    }
              }
              onPointerDown={(e) => handlePointerDown(e, item.id)}
              onPointerUp={(e) => handlePointerUp(e, item.id)}
            >
              {item.emoji}
            </div>
          )
        })}
      </div>
    </div>
  )
}
