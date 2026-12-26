import { useRef, type PointerEvent } from 'react'
import { projectGalleryPath, publicAsset } from '../data/content'
import { prefersReducedMotion } from '../hooks'

type Props = {
  slug: string
  name: string
  images: string[]
  isMobileApp: boolean
  flagship?: boolean
}

export function ProjectDeck({ slug, name, images, isMobileApp, flagship }: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  const deckImages = images.slice(0, 3)
  const totalShots = images.length
  const href = projectGalleryPath(slug)

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || prefersReducedMotion()) return
    const el = stageRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width // 0..1
    const py = (e.clientY - rect.top) / rect.height // 0..1
    const rx = (0.5 - py) * 14 // deg
    const ry = (px - 0.5) * 18 // deg
    el.style.setProperty('--rx', `${rx.toFixed(2)}deg`)
    el.style.setProperty('--ry', `${ry.toFixed(2)}deg`)
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
    el.dataset.active = '1'
  }

  const onPointerLeave = () => {
    const el = stageRef.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
    el.style.setProperty('--mx', '50%')
    el.style.setProperty('--my', '35%')
    delete el.dataset.active
  }

  if (deckImages.length === 0) return null

  return (
    <div
      ref={stageRef}
      className={`case-preview-stage${isMobileApp ? ' case-preview-stage--mobile' : ''}`}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <a
        className={`deck${isMobileApp ? ' deck--mobile' : ' deck--web'}`}
        href={href}
        aria-label={`View all ${totalShots} screenshots of ${name}`}
      >
        {deckImages.map((src, i) => (
          <span className={`deck-card deck-card--${i}`} key={src}>
            {isMobileApp && i === 0 && <span className="phone-notch" aria-hidden="true" />}
            {!isMobileApp && i === 0 && (
              <span className="deck-chrome" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            )}
            <span className="deck-media">
              <img
                src={publicAsset(src)}
                alt={`${name} screenshot ${i + 1}`}
                loading={flagship && i === 0 ? 'eager' : 'lazy'}
                decoding="async"
              />
              {i === 0 && <span className="deck-sheen" aria-hidden="true" />}
            </span>
          </span>
        ))}
      </a>
      <a className="case-preview-caption mono" href={href}>
        View all {totalShots} shots <span className="cap-arrow" aria-hidden="true">→</span>
      </a>
    </div>
  )
}
