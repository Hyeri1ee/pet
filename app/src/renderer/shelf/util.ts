import { groupByMonth, ballsOfDay, topKeywords, keywordRange } from '../../shared/stats'

export { groupByMonth, ballsOfDay, topKeywords, keywordRange }

export const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토']
export const pad = (n: number): string => String(n).padStart(2, '0')
export const ymOf = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
export const dateOf = (d: Date): string => `${ymOf(d)}-${pad(d.getDate())}`

/** 그 날짜가 든 한 주: 일요일부터 토요일까지 7일 */
export const weekOf = (d: Date): Date[] =>
  Array.from({ length: 7 }, (_, i) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay() + i))

/** '12월 13일 – 19일', 달이 걸치면 '12월 27일 – 1월 2일' */
export function weekLabel(days: Date[]): string {
  const [a, b] = [days[0], days[6]]
  const end = a.getMonth() === b.getMonth() ? '' : `${b.getMonth() + 1}월 `
  return `${a.getMonth() + 1}월 ${a.getDate()}일 – ${end}${b.getDate()}일`
}
