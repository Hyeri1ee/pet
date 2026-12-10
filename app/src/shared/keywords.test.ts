import { describe, it, expect } from 'vitest'
import { extractKeywords, isAmbiguous } from './keywords'
describe('keywords', () => {
  it('bad day', () => { const r = extractKeywords('회의 때문에 피곤하고 야근까지'); expect(r.keywords).toEqual(['회의', '피곤', '야근']); expect(r.level).toBeLessThanOrEqual(2) })
  it('good day', () => { const r = extractKeywords('칼퇴해서 뿌듯'); expect(r.level).toBe(5); expect(r.keywords).toContain('뿌듯') })
  it('max 3', () => { expect(extractKeywords('회의 야근 피곤 점심 커피 뿌듯').keywords.length).toBeLessThanOrEqual(3) })
  it('unknown', () => { expect(extractKeywords('음')).toEqual({ keywords: [], level: 3 }) })
  it('ambiguous: no keyword', () => { const t = '음'; expect(isAmbiguous(t, extractKeywords(t))).toBe(true) })
  it('ambiguous: mixed good and bad', () => { const t = '회의는 힘들었는데 칭찬받아서 뿌듯'; expect(isAmbiguous(t, extractKeywords(t))).toBe(true) })
  it('not ambiguous: clear bad', () => { const t = '회의 때문에 피곤하고 야근까지'; expect(isAmbiguous(t, extractKeywords(t))).toBe(false) })
  it('not ambiguous: clear good', () => { const t = '칼퇴해서 뿌듯'; expect(isAmbiguous(t, extractKeywords(t))).toBe(false) })
  it('not ambiguous: single keyword', () => { const t = '점심 맛있었다'; expect(isAmbiguous(t, extractKeywords(t))).toBe(false) })
})
