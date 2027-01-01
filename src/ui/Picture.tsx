import type { Unit } from '../content'
import { CELLS, cellOwners, COLUMNS, laidCells, laidTiles } from '../core/picture'
import type { Progress } from '../core/progress'
import { language } from '../language'
import { Mixed } from './RuleBody'

const files = import.meta.glob<string>('#sprache/pictures/*.svg', { eager: true, query: '?url', import: 'default' })

const fileOf = (unit: Unit) => Object.entries(files).find(([path]) => path.endsWith(`/${unit.id}.svg`))?.[1]

const JOINTS = 'M100 0V400M200 0V400M300 0V400M400 0V400M500 0V400M0 100H600M0 200H600M0 300H600'

type Props = { unit: Unit; progress: Progress; fresh?: string[] }

/** Das Bild einer Einheit. Leere Fliesen verdecken, was noch fehlt, `fresh` wird gerade aufgedeckt. */
export function Picture({ unit, progress, fresh = [] }: Props) {
  const owners = cellOwners(unit)
  const tiles = laidTiles(unit, progress)
  const laid = tiles.size
  const order = owners.flatMap((id, cell) => (fresh.includes(id) ? cell : []))

  return (
    <div className="picture" role="img" aria-label={laid === CELLS ? unit.picture.de : `Bild mit ${laid} von ${CELLS} Fliesen`}>
      <img src={fileOf(unit)} alt="" />
      <svg viewBox="0 0 600 400" aria-hidden="true">
        {owners.map((id, cell) => {
          const isFresh = order.includes(cell)
          if (tiles.has(id) && !isFresh) return null
          return (
            <g key={cell} transform={`translate(${(cell % COLUMNS) * 100} ${Math.floor(cell / COLUMNS) * 100})`}>
              <g className={isFresh ? 'cover lifting' : 'cover'} style={isFresh ? { animationDelay: `${500 + order.indexOf(cell) * 160}ms` } : undefined}>
                <rect width="100" height="100" />
                <path d="M50 22L78 50L50 78L22 50ZM0 0H20L0 20ZM100 0V20L80 0ZM100 100H80L100 80ZM0 100V80L20 100Z" />
              </g>
            </g>
          )
        })}
        <path d={JOINTS} className="joints" />
      </svg>
    </div>
  )
}

/** Was zu sehen ist, verrät erst das fertige Bild. */
export const PictureTitle = ({ unit, progress }: Pick<Props, 'unit' | 'progress'>) =>
  laidCells(unit, progress) === CELLS && (
    <div className="about-picture">
      <p>
        <span className="foreign" lang={language.code}>
          {unit.picture.text}
        </span>
        <br />
        <span className="strong">{unit.picture.de}</span>
      </p>
      <p>
        <Mixed text={unit.picture.about} />
      </p>
    </div>
  )
