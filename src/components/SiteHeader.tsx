import { useEffect, useState } from 'react'
import { nav, profile } from '../data/content'

export default function SiteHeader() {
  const [open, setOpen] = useState(false)
  const [activeId, setActiveId] = useState<string>('')

  useEffect(() => {
    const onHash = () => setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('hashchange', onHash)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  useEffect(() => {
    const sections = nav
      .map(n => document.getElementById(n.id))
      .filter((el): el is HTMLElement => el !== null)
    if (sections.length === 0) return

    const observer = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(e => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id)
        }
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0 },
    )

    sections.forEach(sec => observer.observe(sec))
    return () => observer.disconnect()
  }, [])

  return (
    <header className={`bar${open ? ' bar-open' : ''}`}>
      <a href="#top" className="brand" aria-label={`${profile.name} — home`}>
        <span className="brand-full">{profile.name}</span>
        <span className="brand-short" aria-hidden="true">
          Sameer Basit
        </span>
      </a>
      <button
        type="button"
        className="bar-toggle"
        aria-expanded={open}
        aria-controls="site-nav"
        onClick={() => setOpen(v => !v)}
      >
        {open ? 'Close' : 'Menu'}
      </button>
      <nav id="site-nav" className="bar-nav" aria-label="Primary">
        <ul>
          {nav.map(n => (
            <li key={n.id}>
              <a
                href={`#${n.id}`}
                aria-current={activeId === n.id ? 'location' : undefined}
                onClick={() => setOpen(false)}
              >
                {n.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
