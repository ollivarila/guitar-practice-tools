import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Fretboard } from './Fretboard'
import { listenForNotes } from './microphone'
import {
  STRINGS,
  fretOf,
  fretsFor,
  judge,
  noteLabel,
  noteSpoken,
  pickNote,
  pitchClassOf,
} from './music'

const NEXT_CARD_DELAY_MS = 1200
// Ignore the mic while the app itself is speaking
const SPEECH_MUTE_MS = 800

export default function App() {
  const [string, setString] = useState(STRINGS[0])
  const [accidentals, setAccidentals] = useState(false)
  const [voice, setVoice] = useState(true)
  const [started, setStarted] = useState(false)
  const [micError, setMicError] = useState(false)

  const [note, setNote] = useState(() => pickNote(false))
  const [solved, setSolved] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [heard, setHeard] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const mutedUntil = useRef(0)

  function nextCard(withAccidentals = accidentals) {
    const next = pickNote(withAccidentals, note)
    setNote(next)
    setSolved(false)
    setRevealed(false)
    setHeard(null)
    if (started) speak(next)
  }

  function speak(pitchClass: number) {
    if (!voice) return
    mutedUntil.current = performance.now() + SPEECH_MUTE_MS
    speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(noteSpoken(pitchClass))
    utterance.lang = 'en-US'
    speechSynthesis.speak(utterance)
  }

  const onNote = useEffectEvent((midi: number) => {
    if (solved || performance.now() < mutedUntil.current) return
    setHeard(midi)
    if (judge(string, note, midi) === 'correct') {
      setSolved(true)
      setScore((s) => s + 1)
    }
  })

  const onSolvedTimeout = useEffectEvent(() => nextCard())

  useEffect(() => {
    if (!started) return
    return listenForNotes(
      (midi) => onNote(midi),
      () => setMicError(true),
    )
  }, [started])

  useEffect(() => {
    if (!solved) return
    const timer = setTimeout(() => onSolvedTimeout(), NEXT_CARD_DELAY_MS)
    return () => clearTimeout(timer)
  }, [solved])

  const answerFrets = fretsFor(string, note)
  const answer = answerFrets
    .map((fret) => (fret === 0 ? 'Open' : `Fret ${fret}`))
    .join(' or ')

  function feedback() {
    if (solved) return `Correct! ${answer}`
    if (revealed) return answer
    if (heard !== null) {
      return judge(string, note, heard) === 'wrong-octave'
        ? 'Right note, wrong octave'
        : `Heard ${noteLabel(pitchClassOf(heard))}`
    }
    return micError ? '' : 'Listening…'
  }

  return (
    <main>
      <fieldset className="strings">
        <legend>String</legend>
        {STRINGS.map((s) => (
          <button
            key={s.number}
            aria-pressed={s === string}
            aria-label={`String ${s.number}, ${s.name}`}
            onClick={() => {
              setString(s)
              setScore(0)
              nextCard()
            }}
          >
            {s.name}
          </button>
        ))}
      </fieldset>

      <section className={solved ? 'card solved' : 'card'}>
        {started ? (
          <>
            <h1>{noteLabel(note)}</h1>
            <p role="status">{feedback()}</p>
          </>
        ) : (
          <button
            className="primary"
            onClick={() => {
              setStarted(true)
              speak(note)
            }}
          >
            Start
          </button>
        )}
      </section>

      <Fretboard
        string={string}
        answerFrets={solved || revealed ? answerFrets : []}
        wrongFret={solved || heard === null ? null : fretOf(string, heard)}
      />

      {started && (
        <div className="row">
          <button onClick={() => setRevealed(true)} disabled={solved}>
            Show fret
          </button>
          <button onClick={() => nextCard()}>Skip</button>
          <span>Correct: {score}</span>
        </div>
      )}

      {micError && (
        <p className="error">
          Microphone unavailable. Allow access and reload, or practice with Show
          fret and Skip.
        </p>
      )}

      <div className="row">
        <label>
          <input
            type="checkbox"
            checked={accidentals}
            onChange={(e) => {
              setAccidentals(e.target.checked)
              nextCard(e.target.checked)
            }}
          />
          Sharps / flats
        </label>
        <label>
          <input
            type="checkbox"
            checked={voice}
            onChange={(e) => setVoice(e.target.checked)}
          />
          Say note aloud
        </label>
      </div>
    </main>
  )
}
