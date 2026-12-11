import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Box,
  Bug,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Image as ImageIcon,
  Keyboard,
  Lightbulb,
  MessageCircle,
  RefreshCw,
  Rocket,
  Search,
  Send,
  Settings2,
  Sparkles,
} from 'lucide-react'
import { apiUrl } from '../lib/api.js'

const CATEGORIES = [
  { id: 'all', label: 'All topics' },
  { id: 'getting-started', label: 'Getting started' },
  { id: 'ai', label: 'AI assistant' },
  { id: 'images', label: 'Images & 3D' },
  { id: 'studio', label: 'Studio' },
  { id: 'account', label: 'Account' },
]

const ARTICLES = [
  {
    id: 'start',
    title: 'Start your first project',
    category: 'getting-started',
    readTime: '4 min',
    excerpt: 'Move from the Home dashboard into a working project in three steps.',
    body: 'Open Home, choose New Project, then pick a template. Studio opens with the workspace ready. You can also start from Chat if you only want to plan or write code. Everything you create during the preview stays in this browser.',
  },
  {
    id: 'assistant',
    title: 'Get better answers from the assistant',
    category: 'ai',
    readTime: '5 min',
    excerpt: 'Write prompts that give VUX AI the context it needs.',
    body: 'Say what you want to build, what you already have, and what should stay the same. Paste errors in full. For long tasks, ask for a plan first, then work through it one step at a time. Ask VUX AI to explain unfamiliar code before changing it.',
  },
  {
    id: 'images',
    title: 'Generate images and 3D objects',
    category: 'images',
    readTime: '4 min',
    excerpt: 'Use prompts, aspect ratios, and styles without hunting through settings.',
    body: 'On Image Generation, describe the scene, choose an aspect ratio and style, then press Generate image. Every result is collected under Recent generations, where you can reopen, download, or reuse it as a reference. On 3D Object, describe the shape you want or upload an image to convert.',
  },
  {
    id: 'studio',
    title: 'Work inside Studio',
    category: 'studio',
    readTime: '6 min',
    excerpt: 'Understand the editor, file tree, and AI panel.',
    body: 'Studio keeps files on the left, the editor in the centre, and the assistant on the right. Use the AI panel for plans and edits, and keep related files open so the assistant has the context you already have. Save a working version before a large refactor.',
  },
  {
    id: 'account',
    title: 'Sign in and manage your session',
    category: 'account',
    readTime: '3 min',
    excerpt: 'Preview access uses a username only.',
    body: 'Enter a username on the sign-in screen to open the workspace. The session is stored on this device, so a reload keeps you signed in. Use Settings → Account → Log out to clear the session, or clear site data in your browser.',
  },
  {
    id: 'shortcuts',
    title: 'Keyboard shortcuts',
    category: 'studio',
    readTime: '2 min',
    excerpt: 'The fastest path around the workspace.',
    body: 'Ctrl + K opens the command palette. Esc closes menus and dialogs. Enter sends a chat message and Shift + Enter adds a new line. Ctrl + Enter generates an image. These shortcuts are also listed in Settings.',
  },
]

const FAQS = [
  {
    q: 'Do I need an email or password?',
    a: 'No. During the preview you sign in with a username only. The session is stored in this browser, and email sign-in returns after the preview.',
  },
  {
    q: 'Where are my chats saved?',
    a: 'Chat threads and preferences are saved in this browser. Clearing site data or using Settings → Account → Log out removes them. Nothing is sent to a database during the preview.',
  },
  {
    q: 'What can VUX AI create?',
    a: 'Chat answers and code, watermark-free images, and 3D object files. Each workspace is available from the sidebar and from the Home quick tools.',
  },
  {
    q: 'Why did a request fail?',
    a: 'The workspace has automatic fallbacks, but a service can still be busy. Wait a few seconds and try again. If chat keeps failing, open Help → Contact and send a report with the steps you took.',
  },
  {
    q: 'Can I download what I create?',
    a: 'Yes. Generated images have a Download button in the preview and in Recent generations. 3D models can be downloaded from the 3D workspace.',
  },
  {
    q: 'Is there a support team online right now?',
    a: 'This is a preview build. Reports sent from this page are stored with the workspace for the team building it; there is no live chat or phone support during the preview.',
  },
]

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], action: 'Open the command palette' },
  { keys: ['Esc'], action: 'Close a menu, dialog, or palette' },
  { keys: ['Enter'], action: 'Send a chat message' },
  { keys: ['Shift', 'Enter'], action: 'Add a new line in chat' },
  { keys: ['Ctrl', 'Enter'], action: 'Generate an image' },
  { keys: ['Ctrl', 'S'], action: 'Save the active Studio file' },
]

const QUICK_LINKS = [
  { label: 'Getting started', icon: Rocket, target: 'getting-started' },
  { label: 'Ask the assistant', icon: MessageCircle, page: 'chat' },
  { label: 'Create an image', icon: ImageIcon, page: 'image' },
  { label: 'Build a 3D object', icon: Box, page: 'object3d' },
  { label: 'Keyboard shortcuts', icon: Keyboard, target: 'shortcuts' },
  { label: 'Workspace settings', icon: Settings2, page: 'settings' },
]

function Article({ article, open, onToggle }) {
  return (
    <div className="faq-item">
      <button type="button" className="faq-q" onClick={onToggle} aria-expanded={open}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <BookOpen size={16} style={{ color: 'var(--vx-cyan)', flexShrink: 0 }} />
          <span>
            {article.title}
            <span style={{ display: 'block', marginTop: 3, fontSize: 11.5, fontWeight: 400, color: 'var(--vx-muted)' }}>
              {CATEGORIES.find((category) => category.id === article.category)?.label} · {article.readTime}
            </span>
          </span>
        </span>
        <ChevronDown size={16} style={{ flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 160ms ease' }} />
      </button>
      {open && <div className="faq-a">{article.body}</div>}
    </div>
  )
}

export function Help({ setCurrentPage, username }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [openArticle, setOpenArticle] = useState('')
  const [openFaq, setOpenFaq] = useState(0)
  const [feedbackType, setFeedbackType] = useState('suggestion')
  const [feedbackText, setFeedbackText] = useState('')
  const [reports, setReports] = useState([])
  const [loadingReports, setLoadingReports] = useState(false)
  const [feedbackStatus, setFeedbackStatus] = useState({ tone: '', message: '' })

  const loadReports = async () => {
    setLoadingReports(true)
    try {
      const response = await fetch(apiUrl('/api/feedback'))
      const data = await response.json().catch(() => ({}))
      if (response.ok) setReports(Array.isArray(data.items) ? data.items : [])
    } catch {
      /* reports are optional; the form still works */
    } finally {
      setLoadingReports(false)
    }
  }

  useEffect(() => {
    loadReports()
  }, [])

  const query = searchQuery.trim().toLowerCase()

  const filteredArticles = useMemo(() => {
    return ARTICLES.filter((article) => {
      const matchesCategory = category === 'all' || article.category === category
      const matchesQuery = !query
        || article.title.toLowerCase().includes(query)
        || article.excerpt.toLowerCase().includes(query)
        || article.body.toLowerCase().includes(query)
      return matchesCategory && matchesQuery
    })
  }, [category, query])

  const filteredFaqs = useMemo(() => {
    if (!query) return FAQS
    return FAQS.filter((faq) => faq.q.toLowerCase().includes(query) || faq.a.toLowerCase().includes(query))
  }, [query])

  const scrollTo = (id) => {
    setSearchQuery('')
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const go = (page) => setCurrentPage?.(page)

  const submitFeedback = async () => {
    if (!feedbackText.trim()) return
    setFeedbackStatus({ tone: 'pending', message: 'Sending your report…' })
    try {
      const response = await fetch(apiUrl('/api/feedback'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: feedbackType, message: feedbackText.trim(), username }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'The report could not be sent.')
      setFeedbackText('')
      setFeedbackStatus({ tone: 'ok', message: 'Report saved. Thank you — it is attached to this preview workspace.' })
      loadReports()
    } catch (error) {
      setFeedbackStatus({ tone: 'error', message: error.message || 'The report could not be sent. Please try again.' })
    }
  }

  return (
    <div className="app-page">
      <section
        className="panel"
        style={{
          padding: 28,
          marginBottom: 24,
          background: 'radial-gradient(600px 260px at 88% 10%, rgba(56,217,245,0.12), transparent 62%), radial-gradient(480px 240px at 60% 100%, rgba(149,133,255,0.12), transparent 65%), var(--vx-card)',
        }}
      >
        <span className="eyebrow"><CircleHelp size={13} /> Help center</span>
        <h1 style={{ marginTop: 10, fontSize: 30, fontWeight: 650 }}>How can we help?</h1>
        <p className="section-desc" style={{ maxWidth: 520 }}>Search the guides, read the FAQ, or send a report to the team building VUX AI.</p>
        <div style={{ position: 'relative', maxWidth: 560, marginTop: 20 }}>
          <Search size={17} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--vx-muted)', zIndex: 1 }} aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search help articles and FAQs…"
            aria-label="Search help"
            className="field"
            style={{ height: 46, paddingLeft: 42, fontSize: 14 }}
          />
        </div>
      </section>

      <div className="help-grid stagger" style={{ marginBottom: 24 }}>
        {QUICK_LINKS.slice(0, 4).map((link) => {
          const Icon = link.icon
          return (
            <button
              key={link.label}
              type="button"
              className="panel help-card"
              onClick={() => (link.page ? go(link.page) : scrollTo(link.target))}
            >
              <Icon aria-hidden="true" />
              <h3>{link.label}</h3>
              <p>{link.page ? 'Open the workspace' : 'Jump to the guide below'}</p>
            </button>
          )
        })}
      </div>

      <section id="getting-started" style={{ scrollMarginTop: 16, marginBottom: 26 }}>
        <div className="section-head">
          <div>
            <h2 className="section-title">Getting started</h2>
            <p className="section-desc">Three steps from sign-in to your first result.</p>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }} className="getting-grid">
          {[
            { step: '01', title: 'Open the workspace', desc: 'Sign in with a username. No email or password is needed during the preview.', page: 'home', label: 'Go Home' },
            { step: '02', title: 'Pick a tool', desc: 'Chat for answers, Studio for files, Image for visuals, or 3D for models.', page: 'chat', label: 'Open Chat' },
            { step: '03', title: 'Save your result', desc: 'Download images and models, or keep working in the browser across reloads.', page: 'image', label: 'Try Image' },
          ].map((item) => (
            <div key={item.step} className="panel" style={{ padding: 18 }}>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 600, color: 'var(--vx-cyan)' }}>{item.step}</span>
              <h3 style={{ marginTop: 8, fontSize: 15, fontWeight: 600 }}>{item.title}</h3>
              <p style={{ marginTop: 5, fontSize: 12.5, lineHeight: 1.55, color: 'var(--vx-text-2)' }}>{item.desc}</p>
              <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 10, paddingLeft: 0, color: 'var(--vx-cyan)' }} onClick={() => go(item.page)}>
                {item.label} <ArrowRight size={13} />
              </button>
            </div>
          ))}
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 22, alignItems: 'start' }} className="help-layout">
        <div>
          <section style={{ marginBottom: 26 }}>
            <div className="section-head">
              <div>
                <h2 className="section-title">Guides</h2>
                <p className="section-desc">{filteredArticles.length} article{filteredArticles.length === 1 ? '' : 's'}{query ? ` matching “${searchQuery}”` : ''}.</p>
              </div>
            </div>

            <div className="chip-row" style={{ marginBottom: 12 }}>
              {CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`chip-btn ${category === item.id ? 'is-active' : ''}`}
                  onClick={() => setCategory(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredArticles.length ? filteredArticles.map((article) => (
                <Article
                  key={article.id}
                  article={article}
                  open={openArticle === article.id}
                  onToggle={() => setOpenArticle((current) => (current === article.id ? '' : article.id))}
                />
              )) : (
                <div className="panel" style={{ padding: 22, textAlign: 'center' }}>
                  <Search size={24} style={{ color: 'var(--vx-muted)', margin: '0 auto 8px' }} />
                  <p style={{ fontSize: 13.5, fontWeight: 600 }}>No guides match that search</p>
                  <p style={{ marginTop: 4, fontSize: 12.5, color: 'var(--vx-muted)' }}>Try a shorter phrase, or send a report below.</p>
                </div>
              )}
            </div>
          </section>

          <section style={{ marginBottom: 26 }}>
            <div className="section-head">
              <div>
                <h2 className="section-title">Frequently asked</h2>
                <p className="section-desc">Straight answers about the preview.</p>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredFaqs.length ? filteredFaqs.map((faq, index) => {
                const open = openFaq === index
                return (
                  <div key={faq.q} className="faq-item">
                    <button type="button" className="faq-q" onClick={() => setOpenFaq(open ? -1 : index)} aria-expanded={open}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <CircleHelp size={15} style={{ color: 'var(--vx-cyan)', flexShrink: 0 }} />
                        {faq.q}
                      </span>
                      <ChevronDown size={16} style={{ flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 160ms ease' }} />
                    </button>
                    {open && <div className="faq-a">{faq.a}</div>}
                  </div>
                )
              }) : (
                <p style={{ fontSize: 12.5, color: 'var(--vx-muted)' }}>No FAQ matches that search.</p>
              )}
            </div>
          </section>

          <section id="shortcuts" style={{ scrollMarginTop: 16, marginBottom: 26 }}>
            <div className="section-head">
              <div>
                <h2 className="section-title">Keyboard shortcuts</h2>
                <p className="section-desc">Real shortcuts, wired into this workspace.</p>
              </div>
            </div>
            <div className="panel" style={{ padding: '4px 18px' }}>
              {SHORTCUTS.map((shortcut) => (
                <div key={shortcut.action} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--vx-border-soft)' }}>
                  <span style={{ fontSize: 13, color: 'var(--vx-text-2)' }}>{shortcut.action}</span>
                  <span style={{ display: 'flex', gap: 4 }}>
                    {shortcut.keys.map((key) => (
                      <kbd key={key} style={{ minWidth: 26, padding: '4px 7px', textAlign: 'center', border: '1px solid var(--vx-border)', borderBottomWidth: 2, borderRadius: 6, background: 'var(--vx-card-2)', fontSize: 10.5, fontWeight: 600, color: 'var(--vx-text-2)' }}>{key}</kbd>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <section className="panel" style={{ padding: 18 }}>
            <h2 style={{ fontSize: 15, fontWeight: 600 }}>More in the workspace</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 10 }}>
              {QUICK_LINKS.map((link) => {
                const Icon = link.icon
                return (
                  <button
                    key={link.label}
                    type="button"
                    onClick={() => (link.page ? go(link.page) : scrollTo(link.target))}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 8px', border: 0, borderRadius: 8, background: 'transparent', color: 'var(--vx-text-2)', fontSize: 12.5, textAlign: 'left', cursor: 'pointer' }}
                    className="tb-menu-item"
                  >
                    <Icon size={15} /> {link.label}
                  </button>
                )
              })}
            </div>
          </section>

          <section className="insight-card">
            <span className="eyebrow" style={{ color: 'var(--vx-violet)' }}>Tip</span>
            <p>Ask VUX AI to explain unfamiliar code before changing it. Understanding first saves a rebuild later.</p>
          </section>

          <section className="panel" style={{ padding: 18 }}>
            <h2 style={{ fontSize: 15, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={16} style={{ color: 'var(--vx-cyan)' }} /> Preview note
            </h2>
            <p style={{ marginTop: 6, fontSize: 12.5, lineHeight: 1.55, color: 'var(--vx-text-2)' }}>
              This is an early preview. Features may change while it is live, and there is no live support desk during this period.
            </p>
          </section>
        </aside>
      </div>

      <section id="contact" style={{ scrollMarginTop: 16, marginTop: 8 }}>
        <div className="panel" style={{ padding: 22 }}>
          <div className="section-head" style={{ marginBottom: 12 }}>
            <div>
              <h2 className="section-title">Send a report</h2>
              <p className="section-desc">Found a bug or have a suggestion? Reports are stored with this preview workspace for the team building it.</p>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadReports} disabled={loadingReports}>
              <RefreshCw size={14} /> {loadingReports ? 'Loading…' : 'Refresh reports'}
            </button>
          </div>

          <div className="chip-row" style={{ marginBottom: 12 }}>
            <button type="button" className={`chip-btn ${feedbackType === 'suggestion' ? 'is-active' : ''}`} onClick={() => setFeedbackType('suggestion')}>
              <Lightbulb size={13} style={{ marginRight: 5, verticalAlign: -2 }} /> Suggestion
            </button>
            <button type="button" className={`chip-btn ${feedbackType === 'bug' ? 'is-active' : ''}`} onClick={() => setFeedbackType('bug')}>
              <Bug size={13} style={{ marginRight: 5, verticalAlign: -2 }} /> Bug report
            </button>
          </div>

          <label className="field-label" htmlFor="feedback-message">Your report</label>
          <textarea
            id="feedback-message"
            value={feedbackText}
            onChange={(event) => setFeedbackText(event.target.value)}
            rows={4}
            placeholder={feedbackType === 'bug' ? 'What happened, and what did you expect?' : 'What should improve?'}
            className="field"
            style={{ height: 'auto', minHeight: 110 }}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={submitFeedback} disabled={!feedbackText.trim() || feedbackStatus.tone === 'pending'}>
              <Send size={15} /> {feedbackStatus.tone === 'pending' ? 'Sending…' : 'Send report'}
            </button>
            {feedbackStatus.message && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: feedbackStatus.tone === 'error' ? 'var(--vx-error)' : feedbackStatus.tone === 'pending' ? 'var(--vx-muted)' : 'var(--vx-success)' }} role="status">
                {feedbackStatus.tone === 'error' ? <AlertCircle size={14} /> : feedbackStatus.tone === 'ok' ? <CheckCircle2 size={14} /> : null}
                {feedbackStatus.message}
              </span>
            )}
          </div>

          {reports.length > 0 && (
            <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--vx-border-soft)' }}>
              <h3 style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--vx-muted)' }}>Recent reports</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                {reports.slice(0, 5).map((report) => (
                  <div key={report.id || `${report.date}-${report.message}`} style={{ padding: 12, borderRadius: 9, border: '1px solid var(--vx-border)', background: 'var(--vx-card-2)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: 'var(--vx-muted)' }}>
                      <span className="chip" style={{ padding: '1px 7px', fontSize: 10 }}>{report.type === 'bug' ? 'Bug' : 'Suggestion'}</span>
                      <span>{report.username || 'You'}</span>
                      {report.date && <span>· {new Date(report.date).toLocaleString()}</span>}
                    </div>
                    <p style={{ marginTop: 6, fontSize: 12.5, lineHeight: 1.55, color: 'var(--vx-text-2)' }}>{report.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
