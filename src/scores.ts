import type { GuitarString } from './music'

/** Best challenge score per string and note set. */
export type Bests = Record<string, number>

const STORAGE_KEY = 'guitar-practice-tools.bests'

const keyFor = (string: GuitarString, accidentals: boolean) =>
  `${string.number}-${accidentals ? 'all' : 'naturals'}`

export const bestFor = (
  bests: Bests,
  string: GuitarString,
  accidentals: boolean,
): number => bests[keyFor(string, accidentals)] ?? 0

export const withScore = (
  bests: Bests,
  string: GuitarString,
  accidentals: boolean,
  score: number,
): Bests => ({
  ...bests,
  [keyFor(string, accidentals)]: Math.max(
    score,
    bestFor(bests, string, accidentals),
  ),
})

export function loadBests(storage: Pick<Storage, 'getItem'>): Bests {
  try {
    return JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as Bests
  } catch {
    return {}
  }
}

export function saveBests(storage: Pick<Storage, 'setItem'>, bests: Bests) {
  storage.setItem(STORAGE_KEY, JSON.stringify(bests))
}
