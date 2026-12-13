import { PitchDetector } from 'pitchy'
import { frequencyToMidi } from './music'

const MIN_CLARITY = 0.9
const MIN_VOLUME_DB = -45
const HOLD_MS = 100 // a pitch must be steady this long to count as a note
const MIN_HZ = 70
const MAX_HZ = 1000

/**
 * Listens to the microphone. Calls `onNote` continuously while a steady note
 * rings. Returns a function that stops listening.
 */
export function listenForNotes(
  onNote: (midi: number) => void,
  onError: (error: unknown) => void,
): () => void {
  const context = new AudioContext()
  let stream: MediaStream | undefined
  let frame = 0
  let stopped = false

  const stop = () => {
    if (stopped) return
    stopped = true
    cancelAnimationFrame(frame)
    stream?.getTracks().forEach((track) => track.stop())
    void context.close()
  }

  const start = async () => {
    // Voice processing would suppress sustained guitar notes
    const media = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    })
    if (stopped) {
      media.getTracks().forEach((track) => track.stop())
      return
    }
    stream = media
    await context.resume()

    const analyser = context.createAnalyser()
    analyser.fftSize = 4096 // ~7 periods of low E
    context.createMediaStreamSource(media).connect(analyser)

    const samples = new Float32Array(analyser.fftSize)
    const detector = PitchDetector.forFloat32Array(analyser.fftSize)
    detector.minVolumeDecibels = MIN_VOLUME_DB

    let current: number | null = null
    let since = 0

    const tick = (now: number) => {
      analyser.getFloatTimeDomainData(samples)
      const [hz, clarity] = detector.findPitch(samples, context.sampleRate)
      const heard = clarity >= MIN_CLARITY && hz >= MIN_HZ && hz <= MAX_HZ
      const midi = heard ? frequencyToMidi(hz) : null

      if (midi !== current) {
        current = midi
        since = now
      } else if (midi !== null && now - since >= HOLD_MS) {
        onNote(midi)
      }
      frame = requestAnimationFrame(tick)
    }
    if (!stopped) frame = requestAnimationFrame(tick)
  }

  start().catch((error: unknown) => {
    if (stopped) return
    stop()
    onError(error)
  })

  return stop
}
