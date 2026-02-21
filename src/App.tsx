import { useState, useRef, useCallback, useEffect } from 'react'
import { Scene3D } from './Scene3D'
import { MemoryGame } from './games/MemoryGame'
import { SunshineTapGame } from './games/SunshineTapGame'
import { FeedThePlantGame } from './games/FeedThePlantGame'

const PHRASES = [
  "I'm thirsty!",
  "Can you hear the sound?",
  "Water me please!",
  "Ahh, that feels good!",
  "More water, please!",
]

const HIT_RADIUS = 70

type GameMode = 'water' | 'memory' | 'sunshine' | 'feed'

const GAMES: { id: GameMode; label: string; icon: string; short: string }[] = [
  { id: 'water', label: 'Water the plant', icon: '🪣', short: 'Water' },
  { id: 'memory', label: 'Memory match', icon: '🧠', short: 'Memory' },
  { id: 'sunshine', label: 'Sunshine tap', icon: '☀️', short: 'Sun' },
  { id: 'feed', label: 'Feed the plant', icon: '🪴', short: 'Feed' },
]

function App() {
  const [gameMode, setGameMode] = useState<GameMode>('water')
  const [phraseIndex, setPhraseIndex] = useState(0)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isPumping, setIsPumping] = useState(false)
  const [isPouring, setIsPouring] = useState(false)
  const [canPosition, setCanPosition] = useState({ x: 200, y: 24 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const containerRef = useRef<HTMLDivElement>(null)
  const plantScreenRef = useRef({ x: 0, y: 0 })
  const canSizeRef = useRef({ w: 64, h: 48 })
  const isDraggingRef = useRef(false)
  isDraggingRef.current = isDragging

  const currentPhrase = PHRASES[phraseIndex]

  const speak = useCallback(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(currentPhrase)
    u.rate = 0.9
    u.pitch = 1.1
    u.onstart = () => setIsSpeaking(true)
    u.onend = () => setIsSpeaking(false)
    window.speechSynthesis.speak(u)
  }, [currentPhrase])

  const cyclePhrase = useCallback(() => {
    setPhraseIndex((i) => (i + 1) % PHRASES.length)
  }, [])

  const onPlantScreenPosition = useCallback((x: number, y: number) => {
    plantScreenRef.current = { x, y }
  }, [])

  const getSpoutPosition = useCallback(() => {
    const { w, h } = canSizeRef.current
    return { x: canPosition.x + (28 / 64) * w, y: canPosition.y + (8 / 48) * h }
  }, [canPosition])

  const isOverCharacter = useCallback(() => {
    const { x: px, y: py } = plantScreenRef.current
    const { x: sx, y: sy } = getSpoutPosition()
    const dist = Math.hypot(sx - px, sy - py)
    return dist <= HIT_RADIUS
  }, [getSpoutPosition])

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if ((e.target as HTMLElement).closest('[data-watering-can]')) {
        const cont = containerRef.current
        if (!cont) return
        const rect = cont.getBoundingClientRect()
        setDragOffset({
          x: e.clientX - rect.left - canPosition.x,
          y: e.clientY - rect.top - canPosition.y,
        })
        setIsDragging(true)
        ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
      }
    },
    [canPosition]
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return
      const cont = containerRef.current
      if (!cont) return
      const rect = cont.getBoundingClientRect()
      const newX = e.clientX - rect.left - dragOffset.x
      const newY = e.clientY - rect.top - dragOffset.y
      setCanPosition({ x: newX, y: newY })
      const { w: cw } = canSizeRef.current
      const sx = newX + (28 / 64) * cw
      const sy = newY + (8 / 48) * (cw * 48) / 64
      const { x: px, y: py } = plantScreenRef.current
      const dist = Math.hypot(sx - px, sy - py)
      const nextOver = dist <= HIT_RADIUS
      if (nextOver) {
        setIsPumping(true)
        setIsPouring(true)
      } else {
        setIsPumping(false)
        setIsPouring(false)
      }
    },
    [isDragging, dragOffset]
  )

  const resetCanPosition = useCallback(() => {
    const cont = containerRef.current
    if (!cont) return
    const rect = cont.getBoundingClientRect()
    const canW = Math.min(72, Math.max(56, rect.width * 0.18))
    const canH = (canW * 48) / 64
    canSizeRef.current = { w: canW, h: canH }
    setCanPosition({
      x: rect.width - canW - 20,
      y: 20,
    })
  }, [])

  const handlePointerUp = useCallback(() => {
    if (isDragging) {
      setIsDragging(false)
      setIsPumping(false)
      setIsPouring(false)
      // Put watering can back to default position when released
      resetCanPosition()
    }
  }, [isDragging, resetCanPosition])

  useEffect(() => {
    const up = () => setIsDragging(false)
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [])

  useEffect(() => {
    const cont = containerRef.current
    if (!cont) return
    const placeCan = () => {
      if (isDraggingRef.current) return
      const rect = cont.getBoundingClientRect()
      const canW = Math.min(72, Math.max(56, rect.width * 0.18))
      const canH = (canW * 48) / 64
      canSizeRef.current = { w: canW, h: canH }
      setCanPosition({
        x: rect.width - canW - 20,
        y: 20,
      })
    }
    placeCan()
    const ro = new ResizeObserver(placeCan)
    ro.observe(cont)
    return () => ro.disconnect()
  }, [])

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-full min-h-[100dvh] h-[100dvh] overflow-hidden isolate bg-gradient-to-b from-slate-950 to-sp-green-dark text-slate-100 flex flex-col"
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {/* Header – LeafLink style */}
      <header className="flex-shrink-0 z-30 sticky top-0 border-b border-white/10 bg-slate-900/80 backdrop-blur">
        <div className="flex w-full items-center justify-center gap-2.5 py-3.5 px-4">
          <span className="text-xl" aria-hidden>🌿</span>
          <h1 className="text-[1.1rem] font-semibold tracking-tight text-white">Smart Plot</h1>
        </div>
      </header>

      {/* Main content area */}
      <main className="flex-1 relative min-h-0 overflow-hidden">
        {gameMode === 'water' && (
          <>
            {/* Background glow orbs + gradient – LeafLink style */}
            <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden>
              <div className="absolute -left-24 -top-24 h-[320px] w-[320px] rounded-full bg-sp-green-light/12 blur-3xl" />
              <div className="absolute -right-24 -top-16 h-[280px] w-[280px] rounded-full bg-sp-blue-light/10 blur-3xl" />
              <div className="absolute inset-0 bg-gradient-to-b from-slate-950/95 via-sp-green-dark/90 to-slate-950" />
            </div>
            <Scene3D
              isPumping={isPumping}
              isPouring={isPouring}
              onPlantScreenPosition={onPlantScreenPosition}
            />
            {/* Plant message / subtitle – upper area, message-style */}
            <div className="absolute left-4 right-4 top-4 z-10 flex flex-col items-stretch gap-2 max-w-[92vw] sm:left-1/2 sm:right-auto sm:max-w-[360px] sm:-translate-x-1/2">
              <p className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-white/50">Feeling</p>
              <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-white/10 bg-slate-900/90 px-4 py-3 shadow-lg backdrop-blur">
                <button
                  type="button"
                  onClick={cyclePhrase}
                  className="flex-1 min-w-0 text-left text-sm sm:text-base font-medium text-white/95 hover:text-sp-green-light focus:outline-none focus-visible:ring-2 focus-visible:ring-sp-green focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 rounded py-1 transition-colors"
                >
                  “{currentPhrase}”
                </button>
                <button
                  type="button"
                  onClick={speak}
                  title="Play sound"
                  aria-label="Play voice"
                  className={`flex-shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sp-green focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 active:scale-95 ${
                    isSpeaking
                      ? 'bg-sp-green text-black shadow-md animate-pulse'
                      : 'border border-white/10 bg-white/5 text-sp-green-light hover:bg-white/10'
                  }`}
                >
                  <SpeakerIcon />
                </button>
              </div>
            </div>
            <div
              data-watering-can
              className="absolute z-20 cursor-grab active:cursor-grabbing touch-none select-none w-14 sm:w-[72px] aspect-[64/48] drop-shadow-lg"
              style={{ left: canPosition.x, top: canPosition.y }}
              onPointerDown={handlePointerDown}
              role="img"
              aria-label="Watering can"
            >
              <WateringCanIcon isPouring={isPouring && isOverCharacter()} />
            </div>
          </>
        )}

        {gameMode === 'memory' && (
          <div className="absolute inset-0 overflow-auto">
            <div className="pt-4 pb-24 px-4">
              <MemoryGame />
            </div>
          </div>
        )}

        {gameMode === 'sunshine' && (
          <div className="absolute inset-0 overflow-auto">
            <div className="pt-4 pb-24 px-4">
              <SunshineTapGame />
            </div>
          </div>
        )}

        {gameMode === 'feed' && (
          <div className="absolute inset-0 overflow-auto">
            <div className="pt-4 pb-24 px-4">
              <FeedThePlantGame />
            </div>
          </div>
        )}
      </main>

      {/* Bottom nav – LeafLink style */}
      <nav
        className="flex-shrink-0 z-30 flex items-stretch border-t border-white/10 bg-slate-900/80 backdrop-blur pb-[env(safe-area-inset-bottom)]"
        aria-label="Mini games"
      >
        {GAMES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setGameMode(g.id)}
            className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 px-2 min-w-0 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sp-green focus-visible:ring-inset rounded-t-lg ${
              gameMode === g.id
                ? 'bg-sp-green/20 text-sp-green-light font-semibold'
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="text-xl leading-none" aria-hidden>{g.icon}</span>
            <span className="text-[11px] sm:text-xs truncate w-full text-center">{g.short}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6" aria-hidden>
      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
    </svg>
  )
}

function WateringCanIcon({ isPouring }: { isPouring: boolean }) {
  return (
    <svg viewBox="0 0 64 48" className="w-full h-auto block" aria-hidden>
      <defs>
        <linearGradient id="canGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#4a90d9" />
          <stop offset="100%" stopColor="#2d6bb5" />
        </linearGradient>
        <linearGradient id="waterGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
      <path
        fill="url(#canGrad)"
        stroke="#2d6bb5"
        strokeWidth="1.5"
        d="M8 28 L8 42 Q8 46 12 46 L36 46 Q40 46 40 42 L40 28 L44 20 L44 12 Q44 6 38 6 L28 6 L24 2 L20 6 L10 6 Q4 6 4 12 L4 20 Z"
      />
      <path fill="#5a9fd9" d="M24 10 L28 10 L28 14 L24 14 Z" />
      <path fill="#3d7ab8" d="M6 20 L6 28 L8 28 L8 20 L42 20 L42 28 L44 28 L44 20 Z" />
      <path fill="none" stroke="#6bb5e8" strokeWidth="3" strokeLinecap="round" d="M44 18 L58 8" />
      {isPouring && (
        <path
          fill="none"
          stroke="url(#waterGrad)"
          strokeWidth="2"
          strokeLinecap="round"
          d="M56 10 L52 28 L48 38 L44 42"
          className="animate-pulse"
        />
      )}
    </svg>
  )
}

export default App
