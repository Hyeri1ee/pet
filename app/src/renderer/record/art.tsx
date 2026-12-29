// 답 카드 그림. 피그마 SVG 를 받기 전까지의 임시 그림이며, 교체할 때는 이 파일만 바꾸면 된다.
import type { LetterFormat } from '../../shared/letterBank'

const ART: Partial<Record<LetterFormat, string[]>> = {
  choice5: ['①', '②', '③', '④', '⑤'],
  weather: ['☀️', '⛅', '🌧️', '⛈️'],
  time: ['🕕', '🕡', '🕖', '🌙']
}

export function OptionArt({ format, index }: { format: LetterFormat; index: number }): JSX.Element {
  return <span className="art" aria-hidden>{ART[format]?.[index]}</span>
}
