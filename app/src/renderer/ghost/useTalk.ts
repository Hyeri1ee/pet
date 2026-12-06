import { useCallback, useEffect, useRef, useState } from 'react'
import { createSpeaker, situationForTime, type Situation } from '../../shared/dialogue'
import { minIntervalMs } from '../../shared/frequency'
import type { Settings } from '../../shared/types'

/** 말풍선 상태 + 무작위/인사 말 걸기 */
export function useTalk(settings: Settings | null, name: string, busy: boolean) {
  const speaker = useRef(createSpeaker())
  const [text, setText] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const ref = useRef({ settings, name, busy })
  ref.current = { settings, name, busy }

  const hide = useCallback(() => {
    window.clearTimeout(timer.current)
    setText(null)
  }, [])

  const show = useCallback((t: string, ms?: number) => {
    window.clearTimeout(timer.current)
    setText(t)
    const secs = ref.current.settings?.bubbleSeconds ?? 5
    timer.current = window.setTimeout(() => setText(null), ms ?? secs * 1000)
  }, [])

  /** talk 설정과 무관하게 반응 대사(클릭 등)는 항상 말함 */
  const say = useCallback((s: Situation, ms?: number) => {
    show(speaker.current.say(s, { name: ref.current.name }), ms)
  }, [show])

  // 무작위 말 걸기
  useEffect(() => {
    if (!settings?.talk) return
    const base = minIntervalMs(settings.talkFrequency)
    let id: number
    const schedule = (): void => {
      id = window.setTimeout(() => {
        if (!ref.current.busy) {
          const s = Math.random() < 0.5 ? situationForTime(new Date()) : 'random'
          say(s)
        }
        schedule()
      }, base * (0.7 + Math.random() * 0.6))
    }
    schedule()
    return () => window.clearTimeout(id)
  }, [settings?.talk, settings?.talkFrequency, say])

  return { text, say, show, hide }
}
