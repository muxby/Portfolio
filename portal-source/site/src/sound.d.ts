import type { StudyAudio } from './embedded'
export function createSound(options: {
  context: AudioContext
  signal: AbortSignal
  output: AudioNode
}): StudyAudio & { enter(enabled: boolean): void }
