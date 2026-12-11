import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Box,
  Check,
  CircleDot,
  Code2,
  Folder,
  FolderOpen,
  Image as ImageIcon,
  LayoutGrid,
  MessageSquare,
  MoreHorizontal,
  Plus,
  ScanSearch,
  Sparkles,
  Wand2,
  Zap,
} from 'lucide-react'

const INSIGHTS = [
  'Small, clear prompts produce sharper results. Describe the outcome, not just the tool.',
  'Ask VUX AI to explain unfamiliar code before changing it — understanding saves a rebuild.',
  'Generate one strong image, then refine the prompt. Iteration beats a single perfect request.',
  'Keep related files open in Studio so the assistant can see the context you already have.',
  'Save a working version before a large refactor. Fast progress is easier to trust with a checkpoint.',
]

const DEFAULT_PROJECTS = [
  { id: 'game-theory', name: 'Game Theory Building Engine', type: 'Python Project', status: 'Active', edited: '2 hours ago', icon: Code2, tone: 'cyan', progress: 100, health: 'Success' },
  { id: 'assistant', name: 'AI Assistant', type: 'TypeScript Project', status: 'Building', edited: 'Yesterday', icon: MessageSquare, tone: 'violet', progress: 62, health: 'In progress' },
  { id: 'skyfall', name: 'Skyfall Game', type: 'C++ Project', status: 'Active', edited: '3 days ago', icon: LayoutGrid, tone: 'cyan', progress: 84, health: 'Success' },
  { id: 'portfolio', name: 'Portfolio Website', type: 'Web Project', status: 'Active', edited: 'Last week', icon: Folder, tone: 'violet', progress: 100, health: 'Success' },
]

const TOOLS = [
  { id: 'chat', title: 'AI Chat', desc: 'Intelligent conversations and AI assistance.', icon: MessageSquare },
  { id: 'studio', title: 'Creative Studio', desc: 'Your complete creative workspace.', icon: Wand2, tone: 'violet' },
  { id: 'image', title: 'Image Generation', desc: 'Generate stunning AI images.', icon: ImageIcon },
  { id: 'object3d', title: '3D Object', desc: 'Create and explore 3D assets.', icon: Box, tone: 'violet' },
]

const ACTIVITY = [
  { icon: ScanSearch, title: 'Analyzing project structure', time: 'Just now', live: true },
  { icon: Code2, title: 'Generating code suggestion', time: '5 minutes ago' },
  { icon: Zap, title: 'Optimizing workspace performance', time: '15 minutes ago' },
  { icon: Check, title: 'Workspace scan completed', time: '1 hour ago' },
]

const QUICK_ACTIONS = [
  { id: 'chat', title: 'Start AI Chat', sub: 'Ask anything', icon: MessageSquare },
  { id: 'studio', title: 'New Studio', sub: 'Build with files', icon: Wand2, tone: 'violet' },
  { id: 'image', title: 'Generate image', sub: 'Create visuals', icon: ImageIcon },
  { id: 'object3d', title: 'Create 3D object', sub: 'Model an idea', icon: Box, tone: 'violet' },
]

const TEMPLATES = [
  { name: 'Website', desc: 'HTML, CSS, and JavaScript' },
  { name: 'React', desc: 'Vite application' },
  { name: 'Python', desc: 'Backend or script' },
  { name: 'Node.js', desc: 'Server application' },
  { name: 'AI Project', desc: 'Assistant starter' },
  { name: 'Empty', desc: 'Start from scratch' },
]

function readProjects() {
  try {
    const stored = JSON.parse(localStorage.getItem('vux_projects') || '[]')
    if (Array.isArray(stored) && stored.length) {
      return stored.map((project, index) => ({
        ...DEFAULT_PROJECTS[index % DEFAULT_PROJECTS.length],
        name: project.name || DEFAULT_PROJECTS[index % DEFAULT_PROJECTS.length].name,
        type: project.type || DEFAULT_PROJECTS[index % DEFAULT_PROJECTS.length].type,
      }))
    }
  } catch {
    /* fall through to the starter list */
  }
  return DEFAULT_PROJECTS
}

export function Home({ setCurrentPage, username }) {
  const [projects, setProjects] = useState(readProjects)
  const [openProjectMenu, setOpenProjectMenu] = useState('')
  const [showNewProject, setShowNewProject] = useState(false)
  const [insightIndex, setInsightIndex] = useState(0)
  const [now, setNow] = useState(() => new Date())
  const menuRef = useRef(null)

  useEffect(() => {
    const timer = setInterval(() => setInsightIndex((value) => (value + 1) % INSIGHTS.length), 12000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!openProjectMenu) return undefined
    const close = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setOpenProjectMenu('')
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [openProjectMenu])

  const greeting = useMemo(() => {
    const hour = now.getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 18) return 'Good afternoon'
    return 'Good evening'
  }, [now])

  const removeProject = (id) => {
    const next = projects.filter((project) => project.id !== id)
    setProjects(next)
    setOpenProjectMenu('')
    try { localStorage.setItem('vux_projects', JSON.stringify(next)) } catch { /* storage may be blocked */ }
  }

  return (
    <div className="app-page">
      <section className="home-hero vx-rise">
        <div className="home-hero-copy">
          <span className="eyebrow"><Sparkles size={13} /> Your creative workspace</span>
          <h1>{greeting}, {username}.</h1>
          <p>Build, create and bring your ideas to life with the power of VUX AI. Chat, code, generate images, and shape 3D objects in one focused workspace.</p>
          <div className="home-hero-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={() => setShowNewProject(true)}>
              <Plus aria-hidden="true" /> New Project
            </button>
            <button type="button" className="btn btn-outline btn-lg" onClick={() => setCurrentPage('studio')}>
              <FolderOpen aria-hidden="true" /> Open Projects
            </button>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="ring" />
          <div className="ring two" />
          <div className="orb" />
          <span className="spark" />
          <span className="spark" />
          <span className="spark" />
        </div>
      </section>

      <section aria-labelledby="tools-title">
        <div className="section-head">
          <div>
            <h2 id="tools-title" className="section-title">Explore VUX AI</h2>
            <p className="section-desc">Everything you need to build, create and innovate.</p>
          </div>
        </div>
        <div className="tools-grid stagger">
          {TOOLS.map((tool) => {
            const Icon = tool.icon
            return (
              <button key={tool.id} type="button" className="tool-card" onClick={() => setCurrentPage(tool.id)}>
                <span className={`tool-icon ${tool.tone || ''}`}><Icon aria-hidden="true" /></span>
                <h3>{tool.title}</h3>
                <p>{tool.desc}</p>
              </button>
            )
          })}
        </div>
      </section>

      <div className="dash-grid">
        <div className="dash-main">
          <section aria-labelledby="projects-title">
            <div className="section-head">
              <h2 id="projects-title" className="section-title">Recent Projects</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCurrentPage('studio')}>
                View all projects <ArrowRight size={14} />
              </button>
            </div>
            <div className="projects-grid stagger" ref={menuRef}>
              {projects.map((project) => {
                const Icon = project.icon
                const menuOpen = openProjectMenu === project.id
                return (
                  <article key={project.id} className="project-card" onClick={() => setCurrentPage('studio')}>
                    <div className="project-top">
                      <span className={`project-icon ${project.tone === 'violet' ? 'violet' : ''}`}><Icon aria-hidden="true" /></span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
                        <span className="chip">
                          <span className={`chip-dot ${project.status === 'Building' ? 'is-warn' : ''}`} />
                          {project.status}
                        </span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ width: 30, height: 30, padding: 0 }}
                          aria-label={`Actions for ${project.name}`}
                          onClick={(event) => {
                            event.stopPropagation()
                            setOpenProjectMenu(menuOpen ? '' : project.id)
                          }}
                        >
                          <MoreHorizontal size={16} />
                        </button>
                        {menuOpen && (
                          <div
                            className="tb-popover"
                            style={{ top: 34, right: 0, width: 190 }}
                            onClick={(event) => event.stopPropagation()}
                          >
                            <button type="button" className="tb-menu-item" onClick={() => setCurrentPage('studio')}>
                              <FolderOpen /> Open in Studio
                            </button>
                            <button type="button" className="tb-menu-item is-danger" onClick={() => removeProject(project.id)}>
                              <CircleDot /> Remove from list
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    <h3>{project.name}</h3>
                    <p className="project-meta">{project.type} · Edited {project.edited}</p>
                    <div className="project-bar" aria-hidden="true">
                      <span style={{ width: `${project.progress}%` }} />
                    </div>
                    <div className="project-foot">
                      <span>{project.health}</span>
                      <span>{project.status === 'Building' ? `${project.progress}% complete` : 'Ready'}</span>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

          <section aria-labelledby="quick-title">
            <div className="section-head">
              <h2 id="quick-title" className="section-title">Quick Actions</h2>
            </div>
            <div className="quick-grid stagger">
              {QUICK_ACTIONS.map((action) => {
                const Icon = action.icon
                return (
                  <button key={action.id} type="button" className={`quick-card ${action.tone || ''}`} onClick={() => setCurrentPage(action.id)}>
                    <Icon aria-hidden="true" />
                    <span>
                      <span className="quick-title">{action.title}</span>
                      <span className="quick-sub">{action.sub}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        </div>

        <aside className="dash-side" aria-label="Workspace activity">
          <section className="panel" style={{ padding: 18 }}>
            <div className="section-head" style={{ marginBottom: 6 }}>
              <h2 className="section-title" style={{ fontSize: 17 }}>AI Activity</h2>
              <span className="chip"><span className="chip-dot" /> Live</span>
            </div>
            <div className="activity-list">
              {ACTIVITY.map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.title} className={`activity-item ${item.live ? 'is-live' : ''}`}>
                    <span className="activity-icon"><Icon aria-hidden="true" /></span>
                    <div>
                      <div className="activity-title">{item.title}</div>
                      <div className="activity-time">{item.time}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="insight-card" aria-labelledby="insight-title">
            <span className="eyebrow" style={{ color: 'var(--vx-violet)' }}>Daily Insight</span>
            <h2 id="insight-title" className="section-title" style={{ fontSize: 16, marginTop: 6 }}>Make the next step smaller</h2>
            <p key={insightIndex} className="vx-fade">{INSIGHTS[insightIndex]}</p>
            <div style={{ marginTop: 12, fontSize: 11, color: 'var(--vx-muted)' }}>VUX AI workspace guide</div>
          </section>
        </aside>
      </div>

      {showNewProject && (
        <div
          className="vx-fade"
          style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(3, 8, 18, 0.68)', backdropFilter: 'blur(3px)' }}
          onMouseDown={(event) => { if (event.target === event.currentTarget) setShowNewProject(false) }}
        >
          <div className="panel vx-rise" style={{ width: 'min(720px, 100%)', padding: 24 }} role="dialog" aria-modal="true" aria-labelledby="new-project-title">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <h2 id="new-project-title" className="section-title">Create a new project</h2>
                <p className="section-desc">Choose a starting point. Studio opens with the workspace ready.</p>
              </div>
              <button type="button" className="tb-icon" onClick={() => setShowNewProject(false)} aria-label="Close">
                <Plus style={{ transform: 'rotate(45deg)' }} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10, marginTop: 20 }} className="stagger">
              {TEMPLATES.map((template) => (
                <button
                  key={template.name}
                  type="button"
                  className="tool-card"
                  style={{ minHeight: 108, padding: 14 }}
                  onClick={() => { setShowNewProject(false); setCurrentPage('studio') }}
                >
                  <span className="tool-icon" style={{ width: 34, height: 34, marginBottom: 10 }}><Folder size={17} /></span>
                  <h3 style={{ fontSize: 14 }}>{template.name}</h3>
                  <p style={{ fontSize: 11.5 }}>{template.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
