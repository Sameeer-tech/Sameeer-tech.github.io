import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { profile, publicAsset } from './data/content'
import SiteHeader from './components/SiteHeader'
import { hasWebGL, prefersReducedMotion, useIsMobile } from './hooks'
import ErrorBoundary from './components/ErrorBoundary'
import { About, Approach, Contact, Experience, Footer, Projects, Skills, Testimonial } from './components/Sections'

gsap.registerPlugin(ScrollTrigger)
const Scene = lazy(() => import('./components/Scene')) // three.js loads after first paint

const LOADER_SEEN_KEY = 'portfolio_loader_seen'

function hasSeenLoader() {
  try {
    return sessionStorage.getItem(LOADER_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

function markLoaderSeen() {
  try {
    sessionStorage.setItem(LOADER_SEEN_KEY, '1')
  } catch {
    /* ignore storage errors */
  }
}

export default function App() {
  const root = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const [skipLoader] = useState(hasSeenLoader)
  const [loaded, setLoaded] = useState(hasSeenLoader)
  const mobile = useIsMobile()
  const [gl] = useState(hasWebGL)

  useEffect(() => {
    const reduced = prefersReducedMotion()
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          markLoaderSeen()
          setLoaded(true)
        },
      })
      if (reduced || skipLoader) {
        tl.set('.loader', { autoAlpha: 0, display: 'none' })
        if (!reduced) {
          tl.from('.hero [data-in]', { y: 24, autoAlpha: 0, duration: 0.55, ease: 'power3.out', stagger: 0.06 })
        }
      } else {
        tl.from('.loader span', { yPercent: 110, duration: 0.55, ease: 'power3.out', stagger: 0.035 })
          .to('.loader', { autoAlpha: 0, duration: 0.35, delay: 0.2, onComplete: () => gsap.set('.loader', { display: 'none' }) })
          .from('.hero [data-in]', { y: 32, autoAlpha: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 }, '-=0.1')
      }
      if (!reduced) {
        gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach(el =>
          gsap.from(el, { y: 32, autoAlpha: 0, duration: 0.75, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } }))
        gsap.to(bar.current, { scaleX: 1, ease: 'none', scrollTrigger: { scrub: 0.2, start: 0, end: 'max' } })
      }
    }, root)
    return () => ctx.revert()
  }, [skipLoader])

  return (
    <div ref={root}>
      {!skipLoader && (
        <div className="loader" aria-hidden="true">
          <p>{[...profile.name.toUpperCase()].map((c, i) => <span key={i}>{c === ' ' ? '\u00a0' : c}</span>)}</p>
        </div>
      )}
      <div className="progress" ref={bar} aria-hidden="true" />
      <a className="skip" href="#main">Skip to content</a>
      {gl && (
        <div className="scene scene--scroll" aria-hidden="true">
          <ErrorBoundary>
            <Suspense fallback={null}>{loaded || prefersReducedMotion() ? <Scene mobile={mobile} /> : null}</Suspense>
          </ErrorBoundary>
        </div>
      )}
      <SiteHeader />
      <main id="main" className="site-main">
        <section className="hero" id="top">
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="mono" data-in>{profile.location}</p>
              <h1 data-in>{profile.name}<span>{profile.title}</span></h1>
              <p className="lead" data-in>I build web applications, software systems, mobile apps and business tools: the kind that run a shop floor, not just a demo.</p>
              <p className="mono hero-avail" data-in>{profile.availability}</p>
              <div className="cta-row hero-cta-row" data-in>
                <a className="cta" href="#projects">View Projects</a>
                <a className="cta ghost" href={publicAsset(profile.resumeFile)} download>Download Resume</a>
                <a className="cta-text" href="#contact">Let's work together →</a>
              </div>
            </div>
            <figure className="hero-photo" data-in>
              <div className="hero-photo-frame">
                <img
                  src={publicAsset(profile.photo)}
                  alt={`Portrait of ${profile.name}, ${profile.title}`}
                  width={280}
                  height={280}
                  fetchPriority="high"
                  decoding="async"
                />
              </div>
            </figure>
          </div>
        </section>
        <About /><Skills /><Projects /><Approach /><Testimonial /><Experience /><Contact />
      </main>
      <Footer />
    </div>
  )
}
