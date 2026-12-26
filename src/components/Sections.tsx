import { useState } from 'react'
import {
  aboutAreas,
  education,
  experience,
  flagshipProjectSlug,
  principles,
  profile,
  projectFilterOrder,
  projectGalleryPath,
  projectTagLabels,
  projects,
  publicAsset,
  skills,
  testimonial,
  whatsappHref,
  type Project,
  type ProjectTag,
  type Skill,
} from '../data/content'
import { CopyButton } from './CopyButton'
import { ProjectDeck } from './ProjectDeck'
import { ProjectDemoAccess } from './ProjectDemoAccess'

const Head = ({ n, id, title }: { n: string; id: string; title: string }) => (
  <header className="head" data-reveal><span className="idx">{n}</span><h2 id={id}>{title}</h2></header>
)

export const About = () => (
  <section id="about" aria-labelledby="h-about" className="sec">
    <Head n="01" id="h-about" title="About" />
    <div className="two about-grid">
      <div className="about-copy" data-reveal>
        <p className="lead">
          I'm Sameer, a software developer in {profile.location}. I build web applications, mobile and desktop apps, and the back-end systems behind them, mostly for real businesses with real workflows.
        </p>
        <p className="mono build-note">{profile.soloBuildLine}</p>
      </div>
      <ul className="tags" data-reveal>{aboutAreas.map(a => <li key={a}>{a}</li>)}</ul>
    </div>
  </section>
)

export function Skills() {
  const [active, setActive] = useState<Skill>(() => skills.find(s => s.name.startsWith('Flutter')) ?? skills[0])
  return (
    <section id="skills" aria-labelledby="h-skills" className="sec">
      <Head n="02" id="h-skills" title="Skills" />
      <div className="skills" data-reveal>
        <ul className="skill-list">
          {skills.map(s => (
            <li key={s.name}>
              <button
                type="button"
                aria-pressed={s === active}
                className={s === active ? 'on' : ''}
                onMouseEnter={() => setActive(s)}
                onFocus={() => setActive(s)}
                onClick={() => setActive(s)}
              >
                {s.name}
              </button>
            </li>
          ))}
        </ul>
        <div className="skill-detail" aria-live="polite">
          <h3>{active.name}</h3>
          <p>{active.use}</p>
          {active.projects.length > 0 && <p className="mono">Used in: {active.projects.join(', ')}</p>}
        </div>
      </div>
    </section>
  )
}

function ProjectCase({ p, index, flagship }: { p: Project; index: number; flagship?: boolean }) {
  const isMobileShot = p.slug === 'shahco-print-bridge'
  const totalShots = p.images?.length ?? 0
  return (
    <article className={`case${flagship ? ' case-flagship' : ''}`} data-reveal>
      <div className="case-layout">
        <div className="case-content">
          <div className="case-top">
            <span className="mono">
              {flagship ? 'Flagship' : String(index + 1).padStart(2, '0')} / {p.category}
            </span>
            <h3>{p.name}</h3>
          </div>
          {p.tags.length > 0 && (
            <ul className="project-tags" aria-label="Project type">
              {p.tags.map(t => (
                <li key={t}>{projectTagLabels[t]}</li>
              ))}
            </ul>
          )}
          <dl>
            <div><dt>Problem</dt><dd>{p.problem}</dd></div>
            <div><dt>Solution</dt><dd>{p.solution}</dd></div>
            <div><dt>Outcomes</dt><dd><ul className="outcomes">{p.outcomes.map(o => <li key={o}>{o}</li>)}</ul></dd></div>
            <div><dt>Technologies</dt><dd className="mono">{p.tech.join(' · ')}</dd></div>
            {p.demo && (
              <div className="demo-access-cell">
                <dt>Demo access</dt>
                <dd><ProjectDemoAccess demo={p.demo} /></dd>
              </div>
            )}
          </dl>
          {(p.live || p.repo || totalShots > 0) && (
            <p className="links case-links">
              {p.live && <a className="case-link-primary" href={p.live} target="_blank" rel="noreferrer">Live site ↗</a>}
              {totalShots > 0 ? <a href={projectGalleryPath(p.slug)}>Screenshots ({totalShots}) →</a> : null}
              {p.repo && <a href={p.repo} target="_blank" rel="noreferrer">Source ↗</a>}
            </p>
          )}
        </div>
        {p.images && p.images.length > 0 && (
          <ProjectDeck
            slug={p.slug}
            name={p.name}
            images={p.images}
            isMobileApp={isMobileShot}
            flagship={flagship}
          />
        )}
      </div>
    </article>
  )
}

type ProjectFilter = 'all' | ProjectTag

function projectMatchesFilter(p: Project, filter: ProjectFilter) {
  return filter === 'all' || p.tags.includes(filter)
}

export const Projects = () => {
  const [filter, setFilter] = useState<ProjectFilter>('all')
  const ordered = [...projects].sort((a, b) => {
    if (a.slug === flagshipProjectSlug) return -1
    if (b.slug === flagshipProjectSlug) return 1
    return 0
  })
  const visible = ordered.filter(p => projectMatchesFilter(p, filter))
  let n = 0
  return (
    <section id="projects" aria-labelledby="h-projects" className="sec">
      <Head n="03" id="h-projects" title="Projects" />
      <p className="mono projects-note" data-reveal>All projects below are solo builds — designed, developed, and deployed end to end.</p>
      <div className="project-filters" data-reveal role="group" aria-label="Filter projects">
        <button type="button" aria-pressed={filter === 'all'} className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>
          All
        </button>
        {projectFilterOrder.map(tag => (
          <button key={tag} type="button" aria-pressed={filter === tag} className={filter === tag ? 'on' : ''} onClick={() => setFilter(tag)}>
            {projectTagLabels[tag]}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="mono project-filter-empty" data-reveal>
          No projects in this group — try another filter.
        </p>
      ) : (
        visible.map(p => {
          const flagship = p.slug === flagshipProjectSlug
          const index = flagship ? -1 : n++
          return <ProjectCase key={p.slug} p={p} index={index} flagship={flagship} />
        })
      )}
    </section>
  )
}

export const Testimonial = () => {
  if (!testimonial.quote.trim()) return null
  return (
    <section id="endorsement" aria-labelledby="h-endorsement" className="sec testimonial-sec">
      <Head n="—" id="h-endorsement" title="Kind words" />
      <blockquote className="testimonial" data-reveal>
        <p>&ldquo;{testimonial.quote}&rdquo;</p>
        <footer>
          <strong>{testimonial.author}</strong>
          <span className="mono">{testimonial.role}</span>
        </footer>
      </blockquote>
    </section>
  )
}

export const Approach = () => (
  <section id="approach" aria-labelledby="h-approach" className="sec">
    <Head n="04" id="h-approach" title="Build. Understand. Improve." />
    <div className="grid4">{principles.map(([t, d]) => <div key={t} data-reveal><h3>{t}</h3><p>{d}</p></div>)}</div>
  </section>
)

export const Experience = () => (
  <section id="experience" aria-labelledby="h-exp" className="sec">
    <Head n="05" id="h-exp" title="Experience & Education" />
    <div className="two">
      <div data-reveal>
        {experience.map(e => (
          <div key={`${e.org}-${e.period}`} className="row exp-row">
            <h3>{e.org}</h3>
            {e.role && <p className="exp-role">{e.role}</p>}
            {e.period && <p className="mono">{e.period}</p>}
            {e.details.length > 0 && (
              <ul className="exp-details">
                {e.details.map(d => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <div data-reveal>
        {education.map(e => <div key={e.school} className="row"><h3>{e.school}</h3>{(e.program || e.period) && <p className="mono">{[e.program, e.period].filter(Boolean).join(' · ')}</p>}</div>)}
      </div>
    </div>
  </section>
)

export const Contact = () => (
  <section id="contact" aria-labelledby="h-contact" className="sec contact">
    <Head n="06" id="h-contact" title="Let's work together" />
    <p className="lead" data-reveal>Have a project, a system to extend or a bug nobody can find? Send a message.</p>
    <p className="cta-row" data-reveal>
      <a className="cta" href={publicAsset(profile.resumeFile)} download>Download resume (PDF)</a>
    </p>
    <div className="contact-copy-row" data-reveal>
      <a className="cta big" href={`mailto:${profile.email}`}>{profile.email}</a>
      <CopyButton text={profile.email} label="email" />
    </div>
    <div className="contact-copy-row contact-copy-row--phone" data-reveal>
      <a className="contact-phone" href={`tel:${profile.phone.replace(/\s/g, '')}`}>{profile.phone}</a>
      <CopyButton text={profile.phone} label="phone" />
    </div>
    <p className="links" data-reveal>
      <a href={whatsappHref(profile.whatsapp)} target="_blank" rel="noreferrer">WhatsApp</a>
      <a href={profile.linkedin}>LinkedIn</a>
      {profile.github ? <a href={profile.github}>GitHub</a> : null}
    </p>
  </section>
)

export const Footer = () => (
  <footer className="foot">
    <div className="foot-inner">
      <div><strong>{profile.name}</strong><span>{profile.title}</span></div>
      <div className="links">
        <a href={profile.linkedin}>LinkedIn</a>
        {profile.github ? <a href={profile.github}>GitHub</a> : null}
        <a href={`mailto:${profile.email}`}>Email</a>
      </div>
      <small>© {new Date().getFullYear()} {profile.name}</small>
    </div>
  </footer>
)
