import { useState, useCallback, useEffect, useRef } from 'react'

const FALL_DURATION_MS = 3500
const SPAWN_INTERVAL_MS = 1200
const HIT_RADIUS = 36

type Sun = { id: number; x: number; progress: number; hit: boolean }

export function SunshineTapGame() {
  const [suns, setSuns] = useState<Sun[]>([])
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(30)
  const [playing, setPlaying] = useState(false)
  const nextId = useRef(0)
  const spawnTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const progressTimer = useRef<ReturnType<typeof requestAnimationFrame> | null>(null)
  const lastTick = useRef(0)

  const startGame = useCallback(() => {
    setSuns([])
    setScore(0)
    setTimeLeft(30)
    setPlaying(true)
    nextId.current = 0
  }, [])

  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPlaying(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [playing])

  useEffect(() => {
    if (!playing || timeLeft <= 0) return
    spawnTimer.current = setInterval(() => {
      setSuns((prev) => [
        ...prev,
        {
          id: nextId.current++,
          x: 15 + Math.random() * 70,
          progress: 0,
          hit: false,
        },
      ])
    }, SPAWN_INTERVAL_MS)
    return () => {
      if (spawnTimer.current) clearInterval(spawnTimer.current)
    }
  }, [playing, timeLeft])

  useEffect(() => {
    if (!playing || suns.length === 0) return
    lastTick.current = performance.now()
    const tick = (now: number) => {
      const dt = (now - lastTick.current) / FALL_DURATION_MS
      lastTick.current = now
      setSuns((prev) =>
        prev
          .map((s) => (s.hit ? s : { ...s, progress: Math.min(1, s.progress + dt) }))
          .filter((s) => s.progress < 1 || s.hit)
      )
      progressTimer.current = requestAnimationFrame(tick)
    }
    progressTimer.current = requestAnimationFrame(tick)
    return () => {
      if (progressTimer.current) cancelAnimationFrame(progressTimer.current)
    }
  }, [playing, suns.length])

  const handleTap = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!playing) return
      const rect = e.currentTarget.getBoundingClientRect()
      const x = ((e.clientX - rect.left) / rect.width) * 100
      const y = (e.clientY - rect.top) / rect.height
      setSuns((prev) => {
        let hitOne = false
        const next = prev.map((s) => {
          const sunY = s.progress
          const dist = Math.hypot((s.x - x) / 100, sunY - y)
          if (!s.hit && dist * 100 < HIT_RADIUS) {
            hitOne = true
            return { ...s, hit: true }
          }
          return s
        })
        if (hitOne) setScore((sc) => sc + 10)
        return next
      })
    },
    [playing]
  )

  return (
    <div className="flex flex-col items-center gap-4 max-w-md mx-auto">
      <div className="flex items-center justify-between w-full">
        <span className="text-sm font-semibold text-slate-300">Score: {score}</span>
        <span className="text-sm font-semibold text-slate-400">Time: {timeLeft}s</span>
      </div>
      {!playing && timeLeft === 0 && score > 0 && (
        <div className="animate-flip-in text-center px-4 py-3 rounded-2xl border border-sp-green-light/30 bg-sp-green/20 text-sp-green-light font-semibold">
          ☀️ Final score: {score}
        </div>
      )}
      {!playing && (
        <button
          type="button"
          onClick={startGame}
          className="px-6 py-3 rounded-xl bg-sp-green text-black font-bold shadow-lg hover:bg-sp-green-light focus:outline-none focus-visible:ring-2 focus-visible:ring-sp-green-light transition-colors"
        >
          Start game
        </button>
      )}
      <div
        role="button"
        tabIndex={0}
        onClick={handleTap}
        onKeyDown={(e) => e.key === ' ' && handleTap(e as unknown as React.MouseEvent<HTMLDivElement>)}
        className="relative w-full aspect-[4/3] max-h-[280px] rounded-2xl border border-white/10 bg-black/30 overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sp-green"
        style={{ touchAction: 'manipulation' }}
      >
        {playing &&
          suns.map((s) => (
            <div
              key={s.id}
              className="absolute select-none pointer-events-none transition-opacity duration-150 flex items-center justify-center w-14 h-14 text-6xl drop-shadow-[0_0_12px_rgba(250,204,21,0.9)]"
              style={{
                left: `${s.x}%`,
                top: `${s.progress * 100}%`,
                transform: 'translate(-50%, -50%)',
                opacity: s.hit ? 0 : 1,
                filter: 'brightness(1.2) contrast(1.1)',
              }}
            >
              ☀️
            </div>
          ))}
        <p className="absolute bottom-2 left-0 right-0 text-center text-sm text-white/60">
          Tap the suns before they fall!
        </p>
      </div>
    </div>
  )
}
