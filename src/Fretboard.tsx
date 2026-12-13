import { LAST_FRET, STRINGS, type GuitarString } from './music'

const FRET_WIDTH = 34
const STRING_GAP = 20
const NUT_X = 32
const TOP = 12
const WIDTH = NUT_X + LAST_FRET * FRET_WIDTH + 2
const BOTTOM = TOP + (STRINGS.length - 1) * STRING_GAP
const MARKED_FRETS = [3, 5, 7, 9, 12]
const FRETS = Array.from({ length: LAST_FRET + 1 }, (_, fret) => fret)

// Open strings sit left of the nut, other frets between their wires
const dotX = (fret: number) =>
  fret === 0 ? NUT_X / 2 : NUT_X + (fret - 0.5) * FRET_WIDTH
// Like in tabs: high e on top, low E at the bottom
const stringY = (string: GuitarString) => TOP + (string.number - 1) * STRING_GAP

type Props = {
  string: GuitarString
  answerFrets: number[]
  wrongFret: number | null
}

export function Fretboard({ string, answerFrets, wrongFret }: Props) {
  return (
    <svg
      className="fretboard"
      viewBox={`0 0 ${WIDTH} ${BOTTOM + 30}`}
      aria-hidden="true"
    >
      {FRETS.map((fret) => (
        <line
          key={fret}
          className={fret === 0 ? 'nut' : 'fret'}
          x1={NUT_X + fret * FRET_WIDTH}
          x2={NUT_X + fret * FRET_WIDTH}
          y1={TOP}
          y2={BOTTOM}
        />
      ))}
      {STRINGS.map((s) => (
        <line
          key={s.number}
          className={s === string ? 'string active' : 'string'}
          x1={NUT_X}
          x2={WIDTH}
          y1={stringY(s)}
          y2={stringY(s)}
        />
      ))}
      {MARKED_FRETS.map((fret) => (
        <text key={fret} x={dotX(fret)} y={BOTTOM + 25}>
          {fret}
        </text>
      ))}
      {wrongFret !== null && (
        <circle className="wrong" cx={dotX(wrongFret)} cy={stringY(string)} r={7} />
      )}
      {answerFrets.map((fret) => (
        <circle
          key={fret}
          className="answer"
          cx={dotX(fret)}
          cy={stringY(string)}
          r={8}
        />
      ))}
    </svg>
  )
}
