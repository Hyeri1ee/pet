import { groupByMonth, ballsOfDay, topKeywords, pastMonths, keywordRange, carouselPage } from '../../shared/stats'

export { groupByMonth, ballsOfDay, topKeywords, pastMonths, keywordRange, carouselPage }

export const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토']
export const pad = (n: number): string => String(n).padStart(2, '0')
export const ymOf = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
export const dateOf = (d: Date): string => `${ymOf(d)}-${pad(d.getDate())}`
