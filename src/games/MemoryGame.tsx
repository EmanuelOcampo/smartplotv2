import { useState, useCallback, useMemo } from 'react'

const EMOJIS = ['🌱', '🌿', '🍀', '🌻', '🌺', '🪴', '🥬', '🌵']
const PAIRS = 6 // 12 cards

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function MemoryGame() {
  const [cards, setCards] = useState<{ id: number; emoji: string; flipped: boolean; matched: boolean }[]>(() => {
    const emojis = EMOJIS.slice(0, PAIRS)
    const doubled = [...emojis, ...emojis].map((emoji, i) => ({
      id: i,
      emoji,
      flipped: false,
      matched: false,
    }))
    return shuffle(doubled)
  })
  const [firstPick, setFirstPick] = useState<number | null>(null)
  const [moves, setMoves] = useState(0)
  const [locked, setLocked] = useState(false)

  const allMatched = useMemo(() => cards.every((c) => c.matched), [cards])

  const handleClick = useCallback(
    (index: number) => {
      if (locked || cards[index].flipped || cards[index].matched) return
      const next = cards.map((c, i) =>
        i === index ? { ...c, flipped: true } : c
      )
      setCards(next)
      setMoves((m) => m + 1)

      if (firstPick === null) {
        setFirstPick(index)
        return
      }
      const firstCard = cards[firstPick]
      if (firstCard.emoji === cards[index].emoji) {
        setCards((prev) =>
          prev.map((c, i) =>
            i === index || i === firstPick ? { ...c, matched: true } : c
          )
        )
      } else {
        setLocked(true)
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c, i) =>
              i === index || i === firstPick ? { ...c, flipped: false } : c
            )
          )
          setLocked(false)
        }, 700)
      }
      setFirstPick(null)
    },
    [cards, firstPick, locked]
  )

  const reset = useCallback(() => {
    const emojis = EMOJIS.slice(0, PAIRS)
    const doubled = [...emojis, ...emojis].map((emoji, i) => ({
      id: i,
      emoji,
      flipped: false,
      matched: false,
    }))
    setCards(shuffle(doubled))
    setFirstPick(null)
    setMoves(0)
    setLocked(false)
  }, [])

  return (
    <div className="flex flex-col items-center gap-6 max-w-md mx-auto">
      <div className="flex items-center justify-between w-full">
        <span className="text-sm font-semibold text-slate-300">Moves: {moves}</span>
        <button
          type="button"
          onClick={reset}
          className="px-4 py-2 rounded-xl border border-white/10 bg-white/5 font-semibold text-sm text-slate-200 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sp-green transition-colors"
        >
          New game
        </button>
      </div>
      {allMatched && (
        <div className="animate-flip-in text-center px-4 py-3 rounded-2xl border border-sp-green-light/30 bg-sp-green/20 text-sp-green-light font-semibold">
          🎉 You did it in {moves} moves!
        </div>
      )}
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 w-full">
        {cards.map((card, i) => (
          <button
            key={card.id}
            type="button"
            onClick={() => handleClick(i)}
            disabled={locked || card.matched}
            className={`
              aspect-square rounded-xl flex items-center justify-center text-3xl sm:text-4xl
              transition-all duration-200 select-none
              focus:outline-none focus-visible:ring-2 focus-visible:ring-sp-green focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950
              ${card.matched ? 'bg-sp-green/30 border border-sp-green-light/40 scale-95 cursor-default' : 'border border-white/10 active:scale-95'}
              ${!card.flipped && !card.matched ? 'bg-black/20 hover:bg-black/30 hover:border-white/20' : card.flipped || card.matched ? 'bg-white/5' : ''}
            `}
          >
            {card.flipped || card.matched ? card.emoji : '?'}
          </button>
        ))}
      </div>
    </div>
  )
}
