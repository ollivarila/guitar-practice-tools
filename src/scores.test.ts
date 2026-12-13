import { describe, expect, it } from 'vitest'
import { STRINGS } from './music'
import { bestFor, loadBests, saveBests, withScore } from './scores'

const [lowE, a] = STRINGS

function fakeStorage() {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
}

describe('best scores', () => {
  it('starts at zero', () => {
    expect(bestFor({}, lowE, false)).toBe(0)
  })

  it('keeps the highest score', () => {
    const bests = withScore(withScore({}, lowE, false, 9), lowE, false, 4)
    expect(bestFor(bests, lowE, false)).toBe(9)
  })

  it('tracks strings and note sets separately', () => {
    const bests = withScore({}, lowE, false, 9)
    expect(bestFor(bests, a, false)).toBe(0)
    expect(bestFor(bests, lowE, true)).toBe(0)
  })

  it('survives a save and load', () => {
    const storage = fakeStorage()
    saveBests(storage, withScore({}, a, true, 12))
    expect(bestFor(loadBests(storage), a, true)).toBe(12)
  })

  it('falls back to empty on corrupt data', () => {
    expect(loadBests({ getItem: () => '{oops' })).toEqual({})
  })
})
