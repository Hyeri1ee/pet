import type { Level, QuestionKind } from '../../shared/types'

/** Figma Marble(Type × Level) 그림. 단위는 Figma 원본 크기: 쪽지 36 · 편지 48 · 일기 72 */
export const MARBLE_UNIT: Record<QuestionKind, number> = { today: 36, short: 48, long: 72 }

interface Tone { pale: string; light: string; solid: string; dark: string; line: string }
const TONES: Record<Level, Tone> = {
  5: { pale: '#D6ECFF', light: '#8CC8FF', solid: '#3D97F2', dark: '#2369CF', line: '#163F8C' },
  4: { pale: '#D8F8D0', light: '#93E08A', solid: '#45BD5C', dark: '#23914A', line: '#125C33' },
  3: { pale: '#FFF6C4', light: '#FFE57A', solid: '#FFCB2E', dark: '#EDA20F', line: '#A3660A' },
  2: { pale: '#FFE3C7', light: '#FFB87A', solid: '#FF8A2E', dark: '#E0601A', line: '#97390D' },
  1: { pale: '#FFD9D9', light: '#FF9191', solid: '#EC3F46', dark: '#BD2233', line: '#7A1020' }
}

const CRESCENT = 'M23.28 0C26.19 3.12 27.77 7.25 27.7 11.52C27.62 15.79 25.9 19.86 22.88 22.88C19.86 25.9 15.79 27.62 11.52 27.7C7.25 27.77 3.12 26.19 0 23.28C1.46 24.53 4.02 24.54 7.14 23.32C10.25 22.09 13.68 19.72 16.7 16.7C19.72 13.68 22.09 10.25 23.32 7.14C24.54 4.02 24.53 1.46 23.28 0Z'
const BAND = 'M0 0C2.17 4.87 8.7 4.87 10.87 0C13.05 4.87 19.57 4.87 21.74 0C23.92 4.87 30.44 4.87 32.61 0C34.79 4.87 41.31 4.87 43.48 0V11.25C41.31 16.12 34.79 16.12 32.61 11.25C30.44 16.12 23.92 16.12 21.74 11.25C19.57 16.12 13.05 16.12 10.87 11.25C8.7 16.12 2.17 16.12 0 11.25Z'
const WAVE = 'M.18 5.17C3.44-1.72 13.21-1.72 16.47 5.17C19.73-1.72 29.5-1.72 32.76 5.17C36.01-1.72 45.78-1.72 49.04 5.17C52.3-1.72 62.07-1.72 65.33 5.17C65.81 9.74 65.33 14.36 63.91 18.72C62.5 23.09 60.18 27.11 57.11 30.53C54.03 33.94 50.28 36.67 46.08 38.54C41.89 40.41 37.35 41.38 32.76 41.38C28.16 41.38 23.62 40.41 19.43 38.54C15.23 36.67 11.48 33.94 8.41 30.53C5.33 27.11 3.01 23.09 1.6 18.72C.18 14.36-.3 9.74.18 5.17Z'
const STAR = 'M5.75 0C6.44 3.14 8.35 5.06 11.49 5.75C8.35 6.44 6.44 8.35 5.75 11.49C5.06 8.35 3.14 6.44 0 5.75C3.14 5.06 5.06 3.14 5.75 0Z'

const gid = (prefix: string, kind: QuestionKind, level: Level, part: string): string => `${prefix}-${kind}${level}${part}`

/** 이 그림이 쓰는 그라데이션. 같은 svg 안에서 (종류, 단계)마다 한 번만 넣는다 */
export function MarbleDefs({ prefix, kind, level }: { prefix: string; kind: QuestionKind; level: Level }): JSX.Element {
  const t = TONES[level]
  const id = (part: string): string => gid(prefix, kind, level, part)
  if (kind === 'today') {
    return <linearGradient id={id('a')} x1=".215" y1=".091" x2=".809" y2=".943"><stop stopColor={t.light} /><stop offset="1" stopColor={t.solid} /></linearGradient>
  }
  if (kind === 'short') {
    return (
      <>
        <linearGradient id={id('a')} x1=".25" y1="0" x2=".75" y2="1"><stop stopColor={t.solid} /><stop offset="1" stopColor={t.dark} /></linearGradient>
        <linearGradient id={id('b')} x1=".3" y1="0" x2=".7" y2="1"><stop stopColor={t.pale} /><stop offset="1" stopColor={t.light} /></linearGradient>
      </>
    )
  }
  return (
    <>
      <linearGradient id={id('a')} x1=".7" y1="0" x2=".3" y2="1"><stop stopColor={t.dark} /><stop offset=".55" stopColor={t.solid} /><stop offset="1" stopColor={t.light} /></linearGradient>
      <linearGradient id={id('b')} x1="0" y1="0" x2="0" y2="1"><stop stopColor={t.light} /><stop offset="1" stopColor={t.pale} /></linearGradient>
    </>
  )
}

interface ArtProps {
  prefix: string
  kind: QuestionKind
  level: Level
  line: number // 외곽선 두께(원본 크기 단위)
  shine?: number // 반사광 두께(원본 크기 단위)
}

/** 원본 크기 좌표로 그린 구슬. 크기는 바깥에서 scale 로 맞춘다 */
export function MarbleArt({ prefix, kind, level, line, shine = 3.5 }: ArtProps): JSX.Element {
  const t = TONES[level]
  const fill = (part: string): string => `url(#${gid(prefix, kind, level, part)})`
  if (kind === 'today') {
    return (
      <>
        <circle cx="18" cy="18" r="16.47" fill={fill('a')} />
        <path d={CRESCENT} transform="translate(6.36 6.36)" fill={t.dark} opacity=".55" />
        <circle cx="18" cy="18" r="16.47" fill="none" stroke={t.line} strokeWidth={line} />
      </>
    )
  }
  if (kind === 'short') {
    return (
      <>
        <circle cx="24" cy="24" r="22.49" fill={fill('a')} />
        <path d={BAND} transform="translate(2.26 18.38)" fill={fill('b')} />
        <path d="M10.5 18.76C10.87 14.26 13.87 10.88 18.37 9.76" fill="none" stroke="#fff" strokeWidth={shine} strokeLinecap="round" />
        <circle cx="24" cy="24" r="22.49" fill="none" stroke={t.line} strokeWidth={line} />
      </>
    )
  }
  return (
    <>
      <circle cx="36" cy="36" r="34.48" fill={fill('a')} />
      <path d={WAVE} transform="translate(3.24 27.38)" fill={fill('b')} />
      <path d="M11.12 50.36C8.51 45.85 7.18 40.71 7.27 35.5C7.37 30.28 8.87 25.19 11.64 20.77" fill="none" stroke={t.pale} strokeWidth={shine} strokeLinecap="round" opacity=".8" />
      <ellipse cx="8.05" cy="4.88" rx="8.05" ry="4.88" transform="matrix(.88 -.47 .47 .88 15.11 14.78)" fill="#fff" />
      <path d={STAR} transform="translate(42.9 10.14)" fill="#fff" />
      <path d={STAR} transform="translate(54.96 25.08) scale(.7)" fill="#fff" />
      <path d={STAR} transform="translate(34.85 7.84) scale(.5)" fill="#fff" />
      <circle cx="46.35" cy="58.99" r="2.3" fill="#fff" opacity=".8" />
      <circle cx="29.11" cy="62.44" r="1.61" fill="#fff" opacity=".8" />
      <circle cx="36" cy="36" r="34.48" fill="none" stroke={t.line} strokeWidth={line} />
    </>
  )
}
