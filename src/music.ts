export type GuitarString = { number: number; name: string; openMidi: number }

export const STRINGS: GuitarString[] = [
  { number: 6, name: 'E', openMidi: 40 },
  { number: 5, name: 'A', openMidi: 45 },
  { number: 4, name: 'D', openMidi: 50 },
  { number: 3, name: 'G', openMidi: 55 },
  { number: 2, name: 'B', openMidi: 59 },
  { number: 1, name: 'e', openMidi: 64 },
]

export const LAST_FRET = 12

// Indexed by pitch class: 0 = C ... 11 = B
const NOTES = [
  { label: 'C', spoken: 'C' },
  { label: 'C♯ / D♭', spoken: 'C sharp' },
  { label: 'D', spoken: 'D' },
  { label: 'D♯ / E♭', spoken: 'D sharp' },
  { label: 'E', spoken: 'E' },
  { label: 'F', spoken: 'F' },
  { label: 'F♯ / G♭', spoken: 'F sharp' },
  { label: 'G', spoken: 'G' },
  { label: 'G♯ / A♭', spoken: 'G sharp' },
  { label: 'A', spoken: 'A' },
  { label: 'A♯ / B♭', spoken: 'A sharp' },
  { label: 'B', spoken: 'B' },
]
const NATURALS = [0, 2, 4, 5, 7, 9, 11]
const ALL_NOTES = NOTES.map((_, pitchClass) => pitchClass)

export const pitchClassOf = (midi: number) => midi % 12
export const noteLabel = (pitchClass: number) => NOTES[pitchClass].label
export const noteSpoken = (pitchClass: number) => NOTES[pitchClass].spoken

export const frequencyToMidi = (hz: number) =>
  Math.round(69 + 12 * Math.log2(hz / 440))

/** Frets (0–12) where the note is found on the string. */
export function fretsFor(string: GuitarString, pitchClass: number): number[] {
  const first = (pitchClass - pitchClassOf(string.openMidi) + 12) % 12
  return first + 12 <= LAST_FRET ? [first, first + 12] : [first]
}

/** Fret where the exact pitch is on the string, or null if out of range. */
export function fretOf(string: GuitarString, midi: number): number | null {
  const fret = midi - string.openMidi
  return fret >= 0 && fret <= LAST_FRET ? fret : null
}

export type Verdict = 'correct' | 'wrong-octave' | 'wrong-note'

export function judge(
  string: GuitarString,
  target: number,
  playedMidi: number,
): Verdict {
  if (pitchClassOf(playedMidi) !== target) return 'wrong-note'
  return fretOf(string, playedMidi) === null ? 'wrong-octave' : 'correct'
}

/** Random pitch class, never the same one twice in a row. */
export function pickNote(
  includeAccidentals: boolean,
  previous?: number,
  random: () => number = Math.random,
): number {
  const pool = (includeAccidentals ? ALL_NOTES : NATURALS).filter(
    (note) => note !== previous,
  )
  return pool[Math.floor(random() * pool.length)]
}
