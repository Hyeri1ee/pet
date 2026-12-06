import { useEffect, useState } from 'react'
import type { AppState } from '../../shared/types'

export function useAppState(): AppState | null {
  const [s, setS] = useState<AppState | null>(null)
  useEffect(() => {
    let alive = true
    window.api.getState().then((v) => alive && setS(v))
    const off = window.api.onState((v) => setS(v))
    return () => {
      alive = false
      off()
    }
  }, [])
  return s
}
