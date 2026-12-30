import { useId, useMemo } from 'react'
import type { Level, QuestionKind } from '../../shared/types'
import { packJar } from './jarPack'
import { MARBLE_UNIT, MarbleArt, MarbleDefs } from './Marble'

export interface JarOrb { level: Level; kind: QuestionKind }

interface Props {
  orbs: JarOrb[]
  width?: number
  part?: 'back' | 'front' // 구슬이 병 안으로 들어가는 장면: 구슬을 사이에 두고 유리 뒤와 앞을 따로 그린다
  lid?: boolean // 지난 달 병은 천 뚜껑으로 덮는다
}

const GLASS = 'M24.5 32V38.5C24.5 46.5 4.5 48.5 4.5 68.5V131C4.5 148.5 14.5 156 29.5 156H85.5C100.5 156 110.5 148.5 110.5 131V68.5C110.5 48.5 90.5 46.5 90.5 38.5V32'

/** Figma Jar(115×160): 유리 뒤 → 구슬 → 유리 앞 → 천 뚜껑 */
export function Jar({ orbs, width = 71, lid, part }: Props): JSX.Element {
  const prefix = useId().replace(/:/g, '')
  const key = orbs.map((o) => o.kind).join()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const placed = useMemo(() => packJar(orbs.map((o) => o.kind)), [key])
  const tones = [...new Map(orbs.map((o) => [o.kind + o.level, o])).values()]
  return (
    <svg width={width} height={(width * 160) / 115} viewBox="0 0 115 160" fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
      <defs>{tones.map((o) => <MarbleDefs key={o.kind + o.level} prefix={prefix} kind={o.kind} level={o.level} />)}</defs>
      {part !== 'front' && (
        <>
          <path d={`${GLASS}Z`} fill="#E3F3F8" />
          <path d="M8.5 130C8.5 145.5 17.5 152 30.5 152H84.5C97.5 152 106.5 145.5 106.5 130C104 141.5 96.5 146 84.5 146H30.5C18.5 146 11 141.5 8.5 130Z" fill="#B9DBE6" opacity=".75" />
          <path d="M103 126C102.5 135 99.5 141.5 93.5 144.5" stroke="#fff" strokeWidth="3" opacity=".75" />
        </>
      )}
      {placed.length > 0 && <g className="jar-marbles">{placed.map((p, i) => {
        const o = orbs[i]
        const k = (p.r * 2) / MARBLE_UNIT[o.kind]
        return (
          <g key={i} transform={`translate(${p.x - p.r} ${p.y - p.r}) scale(${k})`}>
            <MarbleArt prefix={prefix} kind={o.kind} level={o.level} line={1.69 / k} shine={2.2 / k} />
          </g>
        )
      })}</g>}
      {part !== 'back' && (
        <>
          <path d="M12.5 72.5V109.5M12.5 118V123" stroke="#fff" strokeWidth="4.4" opacity=".9" />
          <path d={GLASS} stroke="#3D7F99" strokeWidth="3.2" />
          <rect x="20" y="24" width="75" height="10" rx="5" fill="#D3EAF1" stroke="#3D7F99" strokeWidth="3.2" />
          <path d="M27 28.5H42" stroke="#fff" strokeWidth="2.6" />
        </>
      )}
      {lid && (
        <>
          <path d="M9.05 21C9.05 5.5 23.05 0 47.05 0C71.05 0 85.05 5.5 85.05 21L94.05 35.5C95.05 45 81.05 47 75.05 39C70.8 48 60.3 48 56.3 40.5C52.05 48.5 42.05 48.5 37.8 40.5C33.8 48 23.3 48 19.05 39C13.05 47-.95 45 .050 35.5Z" transform="translate(10.45 5)" fill="#FFF8EE" stroke="#8F664B" strokeWidth="3.2" />
          <path d="M31.5 34.5L28.5 39M47.5 36L46.75 40.5M67.5 36L68.25 40.5M83.5 34.5L86.5 39" stroke="#EFD2B6" strokeWidth="2.2" />
          <path d="M19 27.5C35 32 80 32 96 27.5" stroke="#1F1315" strokeWidth="8.4" />
          <path d="M19 27.5C35 32 80 32 96 27.5" stroke="#3A3134" strokeWidth="3.2" />
        </>
      )}
    </svg>
  )
}
