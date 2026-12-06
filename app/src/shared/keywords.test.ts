import { describe, it, expect } from 'vitest'
import { extractKeywords } from './keywords'
describe('keywords', () => {
  it('bad day', () => { const r = extractKeywords('회의 때문에 피곤하고 야근까지'); expect(r.keywords).toEqual(['회의', '피곤', '야근']); expect(r.level).toBeLessThanOrEqual(2) })
  it('good day', () => { const r = extractKeywords('칼퇴해서 뿌듯'); expect(r.level).toBe(5); expect(r.keywords).toContain('뿌듯') })
  it('max 3', () => { expect(extractKeywords('회의 야근 피곤 점심 커피 뿌듯').keywords.length).toBeLessThanOrEqual(3) })
  it('unknown', () => { expect(extractKeywords('음')).toEqual({ keywords: [], level: 3 }) })
})
