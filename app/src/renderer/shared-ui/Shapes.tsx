import type { Shape } from './figmaArt'

/** Figma 도형 목록을 그린다. line 은 선 두께 배율(작은 크기일수록 선을 굵게) */
export function Shapes({ list, line = 1 }: { list: Shape[]; line?: number }): JSX.Element {
  return (
    <>
      {list.map(({ d, f = 'none', s, w = 0, out }, i) => (
        // out: 두 배로 긋고 안쪽 절반은 채움으로 덮어 바깥쪽 선만 남긴다
        <path key={i} d={d} fill={f} stroke={s} strokeWidth={s && w * line * (out ? 2 : 1)} strokeLinecap="round" strokeLinejoin="round" paintOrder={out && 'stroke'} />
      ))}
    </>
  )
}
