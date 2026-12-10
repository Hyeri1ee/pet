import { Menu, MenuItemConstructorOptions } from 'electron'
import type { Settings } from '../shared/types'
import { getState, mutate } from './store'
import { getGhostWindow, openShelf, openSettings, openName, hideGhost, showGhost } from './windows'
import { gracefulQuit } from './ipc'

const MIN = 60000
function set(patch: Partial<Settings>): void {
  mutate((s) => {
    s.settings = { ...s.settings, ...patch }
  })
}

export function hideItems(): MenuItemConstructorOptions[] {
  return [
    { label: '30분', click: () => hideGhost(30 * MIN) },
    { label: '1시간', click: () => hideGhost(60 * MIN) },
    { label: '3시간', click: () => hideGhost(180 * MIN) },
    { label: '다시 켤 때까지', click: () => hideGhost(null) }
  ]
}

export function buildMenu(): Menu {
  const st = getState()
  const s = st.settings
  const radio = <T extends string | number>(vals: T[], cur: T, key: keyof Settings, fmt: (v: T) => string): MenuItemConstructorOptions[] =>
    vals.map((v) => ({
      label: fmt(v), type: 'radio' as const, checked: cur === v,
      click: () => set({ [key]: v } as Partial<Settings>)
    }))
  return Menu.buildFromTemplate([
    { label: '선반 보기', click: openShelf },
    { label: st.ghost.name ? '이름 바꾸기' : '이름 짓기', click: openName },
    { label: '숨기기', submenu: hideItems() },
    { type: 'separator' },
    {
      label: '행동 및 크기',
      submenu: [
        { label: '걷기', type: 'checkbox', checked: s.walk, click: (i) => set({ walk: i.checked }) },
        { label: '중력', type: 'checkbox', checked: s.gravity, click: (i) => set({ gravity: i.checked }) },
        { label: '크기', submenu: radio(['small', 'normal', 'large'] as const, s.size, 'size', (v) => ({ small: '작게', normal: '보통', large: '크게' })[v]) },
        { label: '투명도', submenu: radio([0.4, 0.6, 0.8, 1], s.opacity, 'opacity', (v) => `${Math.round(v * 100)}%`) }
      ]
    },
    {
      label: '말하기',
      submenu: [
        { label: '말하기 켜기', type: 'checkbox', checked: s.talk, click: (i) => set({ talk: i.checked }) },
        { label: '빈도', submenu: radio([1, 2, 3, 4, 5] as const, s.talkFrequency, 'talkFrequency', (v) => `${v}`) },
        { label: '말풍선 시간', submenu: radio([3, 5, 8, 12], s.bubbleSeconds, 'bubbleSeconds', (v) => `${v}초`) }
      ]
    },
    { type: 'separator' },
    { label: '설정', click: openSettings },
    { label: '종료', click: gracefulQuit }
  ])
}

export function showContextMenu(): void {
  const w = getGhostWindow()
  buildMenu().popup(w ? { window: w } : undefined)
}

export { showGhost }
