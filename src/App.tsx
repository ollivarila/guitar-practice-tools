import { useEffect, useEffectEvent, useState } from 'react'
import { Fretboard } from './Fretboard'
import { listenForNotes } from './microphone'
import {
  STRINGS,
  fretOf,
  fretsFor,
  judge,
  noteLabel,
  pickNote,
  pitchClassOf,
} from './music'
import { bestFor, loadBests, saveBests, withScore } from './scores'

const ROUND_SECONDS = 60
const NEXT_CARD_DELAY_MS = { practice: 1200, challenge: 500 }

type Mode = 'practice' | 'challenge'
type Phase = 'idle' | Mode | 'result'

export default function App() {
  const [string, setString] = useState(STRINGS[0])
  const [accidentals, setAccidentals] = useState(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [micError, setMicError] = useState(false)

  const [note, setNote] = useState(() => pickNote(false))
  const [solved, setSolved] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [heard, setHeard] = useState<number | null>(null)

  // Streak in practice, points in a challenge
  const [score, setScore] = useState(0)
  const [clockRunning, setClockRunning] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS)
  const [bests, setBests] = useState(() => loadBests(localStorage))
  const [newBest, setNewBest] = useState(false)

  const playing = phase === 'practice' || phase === 'challenge'
  const listening = phase !== 'idle'

  function nextCard() {
    setNote(pickNote(accidentals, note))
    setSolved(false)
    setRevealed(false)
    setHeard(null)
  }

  function start(mode: Mode) {
    if (phase === 'idle') setMicError(false)
    setPhase(mode)
    setScore(0)
    setClockRunning(false)
    setSecondsLeft(ROUND_SECONDS)
    nextCard()
  }

  function stop() {
    setPhase('idle')
    setClockRunning(false)
    setSolved(false)
    setRevealed(false)
    setHeard(null)
  }

  const onNote = useEffectEvent((midi: number) => {
    if (!playing || solved) return
    setHeard(midi)
    if (judge(string, note, midi) !== 'correct') return
    setSolved(true)
    if (!revealed) setScore((s) => s + 1)
    if (phase === 'challenge') setClockRunning(true)
  })

  const onSolvedTimeout = useEffectEvent(() => nextCard())

  const onTimeUp = useEffectEvent(() => {
    const updated = withScore(bests, string, accidentals, score)
    setNewBest(score > bestFor(bests, string, accidentals))
    setBests(updated)
    saveBests(localStorage, updated)
    stop()
    setPhase('result')
  })

  useEffect(() => {
    if (!listening) return
    return listenForNotes(
      (midi) => onNote(midi),
      () => setMicError(true),
    )
  }, [listening])

  const nextCardDelay =
    NEXT_CARD_DELAY_MS[phase === 'challenge' ? 'challenge' : 'practice']
  useEffect(() => {
    if (!solved) return
    const timer = setTimeout(() => onSolvedTimeout(), nextCardDelay)
    return () => clearTimeout(timer)
  }, [solved, nextCardDelay])

  useEffect(() => {
    if (!clockRunning) return
    const endsAt = performance.now() + ROUND_SECONDS * 1000
    const timer = setInterval(() => {
      const left = Math.ceil((endsAt - performance.now()) / 1000)
      setSecondsLeft(Math.max(0, left))
      if (left <= 0) onTimeUp()
    }, 100)
    return () => clearInterval(timer)
  }, [clockRunning])

  const answerFrets = fretsFor(string, note)
  const answer = answerFrets
    .map((fret) => (fret === 0 ? 'Open' : `Fret ${fret}`))
    .join(' or ')
  const best = bestFor(bests, string, accidentals)

  function feedback() {
    if (solved) return `Correct! ${answer}`
    if (revealed) return answer
    if (heard !== null) {
      return judge(string, note, heard) === 'wrong-octave'
        ? 'Right note, wrong octave'
        : `Heard ${noteLabel(pitchClassOf(heard))}`
    }
    if (micError) return ''
    return phase === 'challenge' && !clockRunning
      ? 'Clock starts on your first correct note'
      : 'Listening…'
  }

  return (
    <main>
      <fieldset className="strings" disabled={playing}>
        <legend>String</legend>
        {STRINGS.map((s) => (
          <button
            key={s.number}
            aria-pressed={s === string}
            aria-label={`String ${s.number}, ${s.name}`}
            onClick={() => {
              setString(s)
              stop()
            }}
          >
            {s.name}
          </button>
        ))}
      </fieldset>

      <section className={solved ? 'card solved' : 'card'}>
        {playing && (
          <>
            <h1>{noteLabel(note)}</h1>
            <p role="status">{feedback()}</p>
          </>
        )}
        {phase === 'idle' && (
          <>
            <div className="row">
              <button onClick={() => start('practice')}>Practice</button>
              <button className="primary" onClick={() => start('challenge')}>
                {ROUND_SECONDS}s challenge
              </button>
            </div>
            <p>{best > 0 ? `Best: ${best}` : 'No best score yet'}</p>
          </>
        )}
        {phase === 'result' && (
          <>
            <h1>{score}</h1>
            <p role="status">{newBest ? 'New best!' : `Best: ${best}`}</p>
            <div className="row">
              <button className="primary" onClick={() => start('challenge')}>
                Try again
              </button>
              <button onClick={stop}>Done</button>
            </div>
          </>
        )}
      </section>

      <Fretboard
        string={string}
        answerFrets={solved || revealed ? answerFrets : []}
        wrongFret={solved || heard === null ? null : fretOf(string, heard)}
      />

      {playing && (
        <div className="row">
          <button
            disabled={solved || revealed}
            onClick={() => {
              setRevealed(true)
              if (phase === 'practice') setScore(0)
            }}
          >
            Show fret
          </button>
          {phase === 'practice' && (
            <button
              onClick={() => {
                if (!solved) setScore(0)
                nextCard()
              }}
            >
              Skip
            </button>
          )}
          <button onClick={stop}>Stop</button>
          <span>
            {phase === 'practice'
              ? `Streak: ${score}`
              : `${secondsLeft}s · Score: ${score}`}
          </span>
        </div>
      )}

      {micError && (
        <p className="error">
          Microphone unavailable. Allow access and start again, or use Practice
          with Show fret and Skip.
        </p>
      )}

      <label>
        <input
          type="checkbox"
          checked={accidentals}
          disabled={playing}
          onChange={(e) => {
            setAccidentals(e.target.checked)
            stop()
          }}
        />
        Sharps / flats
      </label>
    </main>
  )
}
