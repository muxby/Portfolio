export interface StudyAudio {
  readonly on: boolean
  toggle(): void
  sfx(name: string, value?: number): void
  update(state: Record<string, number | boolean>): void
}
export function mountStudy(
  host: HTMLElement,
  sound: StudyAudio,
  seek: (progress: number) => void,
): {
  ready: Promise<void>
  draw(progress: number, bottom: number, reveal: number, push: number, now: number): void
  pause(): void
  dispose(): void
}

