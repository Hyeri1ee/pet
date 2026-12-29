import { app, BrowserWindow } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import type { AppState, Settings, GhostInfo } from '../shared/types'
import { defaultSettings, defaultGhost, syncProfile } from '../shared/schedule'

let state: AppState | null = null
const listeners: Array<(s: AppState) => void> = []

const file = (): string => join(app.getPath('userData'), 'state.json')

export function loadState(): AppState {
  if (state) return state
  let raw: Partial<AppState> = {}
  try {
    raw = JSON.parse(readFileSync(file(), 'utf8'))
  } catch {
    /* 첫 실행 또는 손상 → 기본값 */
  }
  state = {
    settings: { ...defaultSettings(), ...(raw.settings ?? {}) } as Settings,
    ghost: { ...defaultGhost(), ...(raw.ghost ?? {}) } as GhostInfo,
    records: Array.isArray(raw.records) ? raw.records : [],
    details: raw.details ?? {},
    profile: raw.profile,
    stash: raw.stash
  }
  syncProfile(state)
  return state
}

export const getState = (): AppState => loadState()

export function onChange(cb: (s: AppState) => void): void {
  listeners.push(cb)
}

export function saveState(broadcast = true): void {
  const s = loadState()
  try {
    mkdirSync(app.getPath('userData'), { recursive: true })
    writeFileSync(file(), JSON.stringify(s, null, 2))
  } catch (e) {
    console.error('state save failed', e)
  }
  if (broadcast) {
    for (const w of BrowserWindow.getAllWindows()) {
      if (!w.isDestroyed()) w.webContents.send('state', s)
    }
    listeners.forEach((l) => l(s))
  }
}

export function mutate(fn: (s: AppState) => void, broadcast = true): AppState {
  const s = loadState()
  fn(s)
  saveState(broadcast)
  return s
}
