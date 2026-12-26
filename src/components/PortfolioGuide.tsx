import { FormEvent, useCallback, useEffect, useId, useRef, useState } from 'react'
import { profile, publicAsset, whatsappHref } from '../data/content'
import {
  answerPortfolioGuide,
  type GuideContext,
  type GuideLink,
  type GuideReply,
  type GuideTurn,
} from '../guide/portfolioGuide'

type Message = {
  id: number
  role: 'user' | 'guide'
  text: string
  links?: GuideLink[]
  time: string
}

const STORAGE_KEY = 'portfolio_guide_history_v1'
const REPLY_DELAY_MS = { min: 260, max: 460 }

const WELCOME_CARDS = [
  { label: 'Projects & galleries', prompt: 'Open project galleries' },
  { label: 'Accounting demo login', prompt: 'What is the demo login for accounting software?' },
  { label: 'Skills & tech stack', prompt: 'What skills does Sameer have?' },
  { label: 'Hire & contact', prompt: 'Contact & hiring' },
] as const

const FOLLOWUP_CHIPS = [
  'About Sameer',
  'Open project galleries',
  'Resume',
  'Phone number',
  'Contact & hiring',
] as const

let nextId = 1

function nowLabel() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function initialGuideMessage(): Message {
  return {
    id: nextId++,
    role: 'guide',
    text: `Welcome! I'm the assistant for ${profile.name}'s portfolio. I can pull up project galleries, demo credentials, skills, resume, or contact details right away.`,
    time: nowLabel(),
  }
}

function loadMessages(): Message[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return [initialGuideMessage()]
    const parsed = JSON.parse(raw) as Message[]
    if (!Array.isArray(parsed) || parsed.length === 0) return [initialGuideMessage()]
    nextId = Math.max(...parsed.map(m => m.id), 0) + 1
    return parsed
  } catch {
    return [initialGuideMessage()]
  }
}

function delay(ms: number) {
  return new Promise<void>(resolve => window.setTimeout(resolve, ms))
}

function randomReplyDelay() {
  const { min, max } = REPLY_DELAY_MS
  return min + Math.floor(Math.random() * (max - min))
}

function AssistantIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z" />
    </svg>
  )
}

function CopyMsgButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard blocked */
    }
  }
  return (
    <button
      type="button"
      className="guide-msg-action"
      onClick={() => void onCopy()}
      aria-label={copied ? 'Reply copied' : 'Copy reply'}
      title={copied ? 'Copied' : 'Copy reply'}
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

function GuideTyping() {
  return (
    <div className="guide-msg guide-msg--guide guide-msg--typing" aria-label="Assistant is typing">
      <div className="guide-bubble guide-bubble--guide">
        <span className="guide-typing-dot" />
        <span className="guide-typing-dot" />
        <span className="guide-typing-dot" />
      </div>
    </div>
  )
}

function BtnSpinner() {
  return <span className="guide-spinner" aria-hidden="true" />
}

export default function PortfolioGuide() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>(loadMessages)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [pendingChip, setPendingChip] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const fabRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const askLock = useRef(false)

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-24)))
    } catch {
      /* ignore storage errors */
    }
  }, [messages])

  const pushGuide = useCallback((reply: GuideReply) => {
    setMessages(m => [
      ...m,
      { id: nextId++, role: 'guide', text: reply.text, links: reply.links, time: nowLabel() },
    ])
  }, [])

  const ask = useCallback(
    async (text: string, fromChip?: string) => {
      const trimmed = text.trim()
      if (!trimmed || askLock.current) return
      askLock.current = true
      setBusy(true)
      if (fromChip) setPendingChip(fromChip)
      const history: GuideTurn[] = messages.map(({ role, text: t, links }) => ({ role, text: t, links }))
      const ctx: GuideContext = { history }
      setMessages(m => [...m, { id: nextId++, role: 'user', text: trimmed, time: nowLabel() }])
      setDraft('')
      await delay(randomReplyDelay())
      pushGuide(answerPortfolioGuide(trimmed, ctx))
      setBusy(false)
      setPendingChip(null)
      askLock.current = false
    },
    [messages, pushGuide],
  )

  const resetChat = useCallback(() => {
    if (busy) return
    const fresh = [initialGuideMessage()]
    setMessages(fresh)
    setDraft('')
    try {
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
    inputRef.current?.focus({ preventScroll: true })
  }, [busy])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void ask(draft)
  }

  useEffect(() => {
    const onGlobalKey = (ev: KeyboardEvent) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault()
        setOpen(v => !v)
      }
    }
    window.addEventListener('keydown', onGlobalKey)
    return () => window.removeEventListener('keydown', onGlobalKey)
  }, [])

  useEffect(() => {
    if (!open) return
    const isMobileSheet = window.matchMedia('(max-width: 640px)').matches
    const prevOverflow = document.body.style.overflow
    if (isMobileSheet) document.body.style.overflow = 'hidden'
    inputRef.current?.focus({ preventScroll: true })
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setOpen(false)
        fabRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      if (isMobileSheet) document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => {
    if (!open || !listRef.current) return
    listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages, busy, open])

  const isFresh = messages.length === 1 && !busy

  return (
    <>
      <button
        ref={fabRef}
        type="button"
        className={`guide-fab${open ? ' guide-fab--open' : ''}`}
        aria-expanded={open}
        aria-controls="portfolio-guide-panel"
        aria-label={open ? 'Close portfolio assistant' : 'Open portfolio assistant (Ctrl+K)'}
        onClick={() => setOpen(v => !v)}
      >
        <span className="guide-fab-icon" aria-hidden="true">
          <AssistantIcon />
        </span>
        <span className="guide-fab-label">{open ? 'Close' : 'Assistant'}</span>
        {!open && <kbd className="guide-fab-kbd" aria-hidden="true">⌘K</kbd>}
      </button>

      {open && <div className="guide-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />}

      <div
        id="portfolio-guide-panel"
        className={`guide-panel${open ? ' guide-panel--open' : ''}`}
        role="dialog"
        aria-labelledby={titleId}
        hidden={!open}
      >
        <div className="guide-sheet-handle" aria-hidden="true" />
        <header className="guide-head">
          <div className="guide-head-brand">
            <span className="guide-avatar" aria-hidden="true">
              <AssistantIcon />
              <span className="guide-status-dot" />
            </span>
            <div className="guide-head-text">
              <h2 id={titleId} className="guide-title">
                Portfolio Assistant
              </h2>
              <p className="guide-sub">Instant answers · projects, demos & contact</p>
            </div>
          </div>
          <div className="guide-head-actions">
            {messages.length > 1 && (
              <button
                type="button"
                className="guide-icon-btn guide-reset-btn"
                onClick={resetChat}
                disabled={busy}
                aria-label="Reset conversation"
                title="New chat"
              >
                ↺
              </button>
            )}
            <button type="button" className="guide-icon-btn" onClick={() => setOpen(false)} aria-label="Close">
              ×
            </button>
          </div>
        </header>

        <div className="guide-body">
          <div className="guide-messages" ref={listRef} aria-live="polite" aria-relevant="additions">
            {messages.map((msg, idx) => (
              <article key={msg.id} className={`guide-msg guide-msg--${msg.role}`}>
                <div className={`guide-bubble guide-bubble--${msg.role}`}>
                  {msg.text.split('\n').map((line, i) => (
                    <p key={i}>{line || '\u00a0'}</p>
                  ))}
                  {msg.links && msg.links.length > 0 && (
                    <ul className="guide-link-list">
                      {msg.links.map(link => {
                        const external = !link.href.startsWith('#')
                        return (
                          <li key={link.href + link.label}>
                            <a
                              className="guide-link"
                              href={link.href}
                              {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
                              onClick={() => {
                                if (link.href.startsWith('#/projects/')) setOpen(false)
                              }}
                            >
                              <span>{link.label}</span>
                              <span aria-hidden="true">{external ? '↗' : '→'}</span>
                            </a>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  <div className="guide-meta-row">
                    <span className="guide-time">{msg.time}</span>
                    {msg.role === 'guide' && idx > 0 && <CopyMsgButton text={msg.text} />}
                  </div>
                </div>
              </article>
            ))}

            {isFresh && (
              <div className="guide-welcome">
                <div className="guide-welcome-grid" role="group" aria-label="Suggested topics">
                  {WELCOME_CARDS.map(item => (
                    <button
                      key={item.label}
                      type="button"
                      className="guide-welcome-card"
                      onClick={() => void ask(item.prompt, item.label)}
                    >
                      <span>{item.label}</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  ))}
                </div>
                <div className="guide-shortcuts">
                  <a className="guide-shortcut" href={publicAsset(profile.resumeFile)} download>
                    Resume PDF ↓
                  </a>
                  <a className="guide-shortcut" href={whatsappHref(profile.whatsapp)} target="_blank" rel="noreferrer">
                    WhatsApp ↗
                  </a>
                </div>
              </div>
            )}

            {busy && <GuideTyping />}
          </div>
        </div>

        <div className="guide-compose">
          {!isFresh && (
            <div className="guide-quick" role="group" aria-label="Quick follow-ups">
              <div className="guide-quick-row">
                {FOLLOWUP_CHIPS.map(p => (
                  <button
                    key={p}
                    type="button"
                    className="guide-chip"
                    disabled={busy}
                    aria-busy={pendingChip === p}
                    onClick={() => void ask(p, p)}
                  >
                    {pendingChip === p ? (
                      <>
                        <BtnSpinner />
                        <span>{p}</span>
                      </>
                    ) : (
                      p
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form className="guide-form" onSubmit={onSubmit}>
            <label className="visually-hidden" htmlFor="guide-input">
              Ask about this portfolio
            </label>
            <input
              id="guide-input"
              ref={inputRef}
              className="guide-input"
              type="text"
              autoComplete="off"
              enterKeyHint="send"
              placeholder="Ask about projects, skills, or hiring…"
              value={draft}
              disabled={busy}
              onChange={e => setDraft(e.target.value)}
              maxLength={280}
            />
            <button type="submit" className="guide-send" disabled={busy || !draft.trim()} aria-busy={busy}>
              {busy && !pendingChip ? (
                <>
                  <BtnSpinner />
                  <span>Wait</span>
                </>
              ) : (
                'Send'
              )}
            </button>
          </form>
          {draft.length >= 200 && (
            <p className="guide-char-count" aria-live="polite">
              {draft.length} / 280
            </p>
          )}
        </div>
      </div>
    </>
  )
}
