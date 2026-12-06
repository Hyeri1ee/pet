const MIN: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 20, 2: 12, 3: 7, 4: 4, 5: 2 }

/** 말 거는 최소 간격(ms). 1=드묾(20분) … 5=잦음(2분) */
export function minIntervalMs(freq: 1 | 2 | 3 | 4 | 5): number {
  return (MIN[freq] ?? MIN[3]) * 60_000
}
