import { LEVEL_COLORS, LEVEL_STROKES } from '../../shared/types'
import type { Level } from '../../shared/types'

interface Props {
  orbs: Level[]
  width?: number
  lid?: boolean // 지난 달 병은 천 뚜껑으로 덮는다
  onClick?: () => void
}

/** Figma Jar: 유리병에 구슬을 바닥부터 쌓는다 */
export function Jar({ orbs, width = 56, lid, onClick }: Props): JSX.Element {
  return (
    <svg width={width} height={width * 1.25} viewBox="0 0 80 100" onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default', display: 'block' }}>
      <path d="M22 18V23C22 27 8 29 8 42V84Q8 96 22 96H58Q72 96 72 84V42C72 29 58 27 58 23V18z" fill="#E4F3F8" stroke="#3A7E96" strokeWidth="2.6" strokeLinejoin="round" />
      {orbs.slice(0, 30).map((lv, i) => {
        const col = i % 5
        const row = Math.floor(i / 5)
        return <circle key={i} cx={[40, 29.4, 50.6, 18.8, 61.2][col]} cy={88 - row * 9.6} r="5.6" fill={LEVEL_COLORS[lv]} stroke={LEVEL_STROKES[lv]} strokeWidth="1.2" />
      })}
      <path d="M15 44V72M15 77v4" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".85" />
      {lid ? (
        <g strokeLinejoin="round">
          <path d="M23 9Q25 2 40 2t17 7l1 9 8 10q-4 6-10 1-4 6-9 1-4 6-10 0-6 6-10 0-5 5-9-1-6 5-10-1l8-10z" fill="#FFF8EE" stroke="#94664A" strokeWidth="2" />
          <path d="M22 17q18 4 36 0" fill="none" stroke="#1F1418" strokeWidth="3.4" strokeLinecap="round" />
        </g>
      ) : (
        <rect x="18" y="12" width="44" height="7" rx="3.5" fill="#CFEAF1" stroke="#3A7E96" strokeWidth="2.4" />
      )}
    </svg>
  )
}
