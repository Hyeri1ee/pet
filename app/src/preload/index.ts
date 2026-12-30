import { contextBridge, ipcRenderer } from 'electron'
import type { Api } from '../shared/types'

const sub = <T extends unknown[]>(ch: string, cb: (...a: T) => void): (() => void) => {
  const l = (_e: unknown, ...a: unknown[]): void => cb(...(a as T))
  ipcRenderer.on(ch, l)
  return () => ipcRenderer.removeListener(ch, l)
}

const api: Api = {
  getState: () => ipcRenderer.invoke('getState'),
  onState: (cb) => sub('state', cb),
  getDue: () => ipcRenderer.invoke('getDue'),
  submitAnswer: (p) => ipcRenderer.invoke('submitAnswer', p),
  extractKeywords: (t) => ipcRenderer.invoke('extractKeywords', t),
  diaryFollowup: (q, t) => ipcRenderer.invoke('diaryFollowup', q, t),
  saveDiaryDraft: (d) => ipcRenderer.invoke('saveDiaryDraft', d),
  openRecord: (k) => ipcRenderer.send('openRecord', k),
  finishRecord: (l, k) => ipcRenderer.send('finishRecord', l, k),
  onOrb: (cb) => sub('orb', cb),
  onDueChanged: (cb) => sub('due-changed', cb),
  updateSettings: (p) => ipcRenderer.invoke('updateSettings', p),
  setName: (n) => ipcRenderer.invoke('setName', n),
  markFirstRunSeen: () => ipcRenderer.invoke('markFirstRunSeen'),
  openShelf: () => ipcRenderer.send('openShelf'),
  openSettings: () => ipcRenderer.send('openSettings'),
  openName: () => ipcRenderer.send('openName'),
  openAlerts: () => ipcRenderer.send('openAlerts'),
  answerToday: () => ipcRenderer.send('answerToday'),
  onOpenToday: (cb) => sub('open-today', cb),
  onTab: (cb) => sub('tab', cb),
  onFlip: (cb) => sub('flip', cb),
  closeSelf: () => ipcRenderer.send('closeSelf'),
  quit: () => ipcRenderer.send('quit'),
  hideGhost: (ms) => ipcRenderer.send('hideGhost', ms),
  showGhost: () => ipcRenderer.send('showGhost'),
  showContextMenu: () => ipcRenderer.send('showContextMenu'),
  getBounds: () => ipcRenderer.invoke('getBounds'),
  moveWindow: (x, y) => ipcRenderer.send('moveWindow', x, y),
  setIgnoreMouse: (i) => ipcRenderer.send('setIgnoreMouse', i),
  setDrift: (x) => ipcRenderer.send('setDrift', x),
  savePosition: (x, y) => ipcRenderer.send('savePosition', x, y),
  onIdle: (cb) => sub('idle', cb),
  onAskTime: (cb) => sub('ask-time', cb),
  onCommand: (cb) => sub('command', cb)
}
contextBridge.exposeInMainWorld('api', api)
