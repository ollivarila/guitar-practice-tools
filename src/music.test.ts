import { describe, expect, it } from 'vitest'
import { STRINGS, frequencyToMidi, fretOf, fretsFor, judge, noteLabel, pickNote } from './music'

const [lowE, a] = STRINGS
const C = 0
const E = 4
const F = 5

describe('frequencyToMidi', () => {
  it.each([
    [82.41, 40],
    [110, 45],
    [329.63, 64],
    [112, 45], // slightly out of tune
  ])('maps %d Hz to midi %d', (hz, midi) => {
    expect(frequencyToMidi(hz)).toBe(midi)
  })
})

describe('fretsFor', () => {
  it('finds notes on a string', () => {
    expect(fretsFor(lowE, F)).toEqual([1])
    expect(fretsFor(a, C)).toEqual([3])
  })

  it('finds the open note also at fret 12', () => {
    expect(fretsFor(lowE, E)).toEqual([0, 12])
  })
})

describe('fretOf', () => {
  it('locates a pitch on a string', () => {
    expect(fretOf(lowE, 40)).toBe(0)
    expect(fretOf(a, 48)).toBe(3)
    expect(fretOf(lowE, 52)).toBe(12)
  })

  it('is null outside frets 0-12', () => {
    expect(fretOf(a, 44)).toBeNull()
    expect(fretOf(lowE, 53)).toBeNull()
  })
})

describe('judge', () => {
  it('accepts the note on the practiced string', () => {
    expect(judge(lowE, F, 41)).toBe('correct')
    expect(judge(lowE, E, 52)).toBe('correct')
  })

  it('rejects the right note in an octave the string does not have', () => {
    expect(judge(lowE, F, 53)).toBe('wrong-octave')
    expect(judge(a, C, 36)).toBe('wrong-octave')
  })

  it('rejects other notes', () => {
    expect(judge(lowE, F, 42)).toBe('wrong-note')
  })
})

describe('pickNote', () => {
  const picks = (accidentals: boolean, previous?: number) =>
    new Set(
      Array.from({ length: 100 }, (_, i) =>
        noteLabel(pickNote(accidentals, previous, () => i / 100)),
      ),
    )

  it('picks only naturals by default', () => {
    expect([...picks(false)].sort()).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G'])
  })

  it('picks all notes with accidentals', () => {
    expect(picks(true).size).toBe(12)
  })

  it('never repeats the previous note', () => {
    expect(picks(false, C)).not.toContain('C')
  })
})
