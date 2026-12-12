import { useEffect, useMemo, useState } from 'react'
import {
  Bot,
  Check,
  Keyboard,
  LogOut,
  Palette,
  Plug,
  RefreshCw,
  Settings2,
  ShieldCheck,
  User,
} from 'lucide-react'
import { apiUrl } from '../lib/api.js'

const PREFS_KEY = 'vux_prefs'

const DEFAULT_PREFS = {
  notifications: true,
  autoSave: true,
  animations: true,
  compact: false,
  webSearch: true,
  memory: true,
  imageTool: true,
  defaultAspect: '1:1',
  defaultQuality: 'high',
}

const SECTIONS = [
  { id: 'general', label: 'General', icon: Settings2 },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'models', label: 'AI Models', icon: Bot },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'shortcuts', label: 'Keyboard Shortcuts', icon: Keyboard },
  { id: 'account', label: 'Account', icon: User },
]

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], action: 'Open the workspace command palette' },
  { keys: ['Esc'], action: 'Close a dialog, menu, or the palette' },
  { keys: ['Enter'], action: 'Send a chat message' },
  { keys: ['Shift', 'Enter'], action: 'Add a new line in chat' },
  { keys: ['Ctrl', 'Enter'], action: 'Generate an image from the prompt' },
  { keys: ['Ctrl', 'S'], action: 'Save the active Studio file' },
]

function readPrefs() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')
    return { ...DEFAULT_PREFS, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    return DEFAULT_PREFS
  }
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch ${checked ? 'is-on' : ''}`}
      onClick={() => onChange(!checked)}
    />
  )
}

function Row({ title, desc, children }) {
  return (
    <div className="settings-row">
      <div>
        <div className="settings-row-title">{title}</div>
        {desc && <div className="settings-row-desc">{desc}</div>}
      </div>
      {children}
    </div>
  )
}

export function Settings({ setCurrentPage: _setCurrentPage, username, theme = 'dark', onToggleTheme, onSetTheme }) {
  const [activeSection, setActiveSection] = useState('general')
  const [prefs, setPrefs] = useState(readPrefs)
  const [health, setHealth] = useState(null)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)) } catch { /* storage blocked */ }
    document.documentElement.classList.toggle('vx-reduce-motion', !prefs.animations)
    document.documentElement.classList.toggle('vx-compact', prefs.compact)
  }, [prefs])

  const setPref = (key, value) => setPrefs((prev) => ({ ...prev, [key]: value }))

  const handleLogout = () => {
    const keys = [
      'vux_onboarded', 'vux_username', 'vux_vibe', 'vux_auth_mode',
      'vux_local_session', 'vux_local_since', 'vux_supabase_token',
      'vux_supabase_refresh', 'vux_supabase_expires_at',
    ]
    for (const key of keys) localStorage.removeItem(key)
    window.location.href = '/auth'
  }

  const checkServices = async () => {
    setChecking(true)
    try {
      const response = await fetch(apiUrl('/api/health'))
      const data = await response.json().catch(() => ({}))
      setHealth(response.ok ? data : { status: 'offline' })
    } catch {
      setHealth({ status: 'offline' })
    } finally {
      setChecking(false)
    }
  }

  useEffect(() => {
    checkServices()
  }, [])

  const services = useMemo(() => {
    const providers = health?.providers || {}
    const chatOnline = Boolean(providers.gemini || providers.cloudflare || providers.groq)
    const imageOnline = Boolean(providers.cloudflare)
    return [
      { id: 'chat', name: 'Chat service', desc: 'Conversations and code help', online: chatOnline },
      { id: 'image', name: 'Image service', desc: 'Watermark-free image generation', online: imageOnline },
      { id: 'object', name: '3D service', desc: 'Text and image to 3D models', online: Boolean(health?.status === 'ok') },
      { id: 'storage', name: 'Local storage', desc: 'Chats and preferences on this device', online: true },
    ]
  }, [health])

  return (
    <div className="app-page">
      <div className="section-head" style={{ marginBottom: 22 }}>
        <div>
          <span className="eyebrow"><Settings2 size={13} /> Workspace</span>
          <h1 style={{ marginTop: 8, fontSize: 30, fontWeight: 650 }}>Settings</h1>
          <p className="section-desc">Tune how VUX AI looks and behaves for you.</p>
        </div>
        <span className="chip"><span className={`chip-dot ${health?.status === 'ok' ? '' : 'is-warn'}`} /> {health?.status === 'ok' ? 'Services online' : 'Checking services'}</span>
      </div>

      <div className="settings-layout" style={{ maxWidth: 1000 }}>
        <nav className="settings-nav" aria-label="Settings sections">
          {SECTIONS.map((section) => {
            const Icon = section.icon
            return (
              <button
                key={section.id}
                type="button"
                className={`settings-tab ${activeSection === section.id ? 'is-active' : ''}`}
                onClick={() => setActiveSection(section.id)}
                aria-current={activeSection === section.id ? 'page' : undefined}
              >
                <Icon aria-hidden="true" /> {section.label}
              </button>
            )
          })}
        </nav>

        <div className="settings-stack">
          {activeSection === 'general' && (
            <>
              <section className="panel settings-card">
                <h2>Profile</h2>
                <p>The identity used for this preview workspace.</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 18 }}>
                  <span className="sb-avatar" style={{ width: 52, height: 52, fontSize: 20 }}>{String(username || 'V').charAt(0).toUpperCase()}</span>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 600 }}>{username || 'Developer'}</div>
                    <div style={{ fontSize: 12, color: 'var(--vx-muted)', marginTop: 2 }}>Preview access · username only</div>
                  </div>
                  <span className="chip" style={{ marginLeft: 'auto' }}><Check size={12} style={{ color: 'var(--vx-success)' }} /> Active</span>
                </div>
              </section>

              <section className="panel settings-card">
                <h2>Workspace</h2>
                <p>Everyday preferences for this browser.</p>
                <Row title="Notifications" desc="Show the in-app notification dot in the top bar.">
                  <Toggle checked={prefs.notifications} onChange={(value) => setPref('notifications', value)} label="Notifications" />
                </Row>
                <Row title="Auto-save" desc="Keep chat threads and preferences saved on this device.">
                  <Toggle checked={prefs.autoSave} onChange={(value) => setPref('autoSave', value)} label="Auto-save" />
                </Row>
                <Row title="Open at" desc="Where the workspace starts after sign-in.">
                  <select
                    className="field"
                    style={{ width: 180 }}
                    defaultValue={localStorage.getItem('vux_start_page') || 'home'}
                    onChange={(event) => localStorage.setItem('vux_start_page', event.target.value)}
                    aria-label="Start page"
                  >
                    <option value="home">Home</option>
                    <option value="chat">Chat</option>
                    <option value="studio">Studio</option>
                    <option value="image">Image Generation</option>
                  </select>
                </Row>
              </section>

              <section className="panel settings-card">
                <h2>Defaults</h2>
                <p>Starting values for new work.</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14, marginTop: 16 }}>
                  <div>
                    <label className="field-label" htmlFor="default-aspect">Image aspect ratio</label>
                    <select
                      id="default-aspect"
                      className="field"
                      value={prefs.defaultAspect}
                      onChange={(event) => setPref('defaultAspect', event.target.value)}
                    >
                      {['1:1', '16:9', '9:16', '4:3', '3:2', '21:9'].map((ratio) => (
                        <option key={ratio} value={ratio}>{ratio}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="field-label" htmlFor="default-quality">Image quality</label>
                    <select
                      id="default-quality"
                      className="field"
                      value={prefs.defaultQuality}
                      onChange={(event) => setPref('defaultQuality', event.target.value)}
                    >
                      {['fast', 'standard', 'high', 'ultra'].map((quality) => (
                        <option key={quality} value={quality}>{quality}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>
            </>
          )}

          {activeSection === 'appearance' && (
            <>
              <section className="panel settings-card">
                <h2>Theme</h2>
                <p>Choose a look for the whole workspace. Your choice is saved on this device.</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, marginTop: 16 }}>
                  {[
                    { id: 'dark', title: 'Dark', desc: 'Deep navy with cyan and violet accents.', preview: 'linear-gradient(135deg, #0e1728, #1b2c45)' },
                    { id: 'light', title: 'Light', desc: 'Soft daylight surfaces with the same accents.', preview: 'linear-gradient(135deg, #ffffff, #e8eef7)' },
                    { id: 'rose', title: 'Rose', desc: 'Warm plum with pink and lilac accents.', preview: 'linear-gradient(135deg, #2a1725, #5a324d)' },
                    { id: 'violet', title: 'Violet', desc: 'Indigo workspace with violet and sky accents.', preview: 'linear-gradient(135deg, #1f1a38, #4a3f7a)' },
                  ].map((option) => {
                    const active = theme === option.id
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          if (active) return
                          if (onSetTheme) onSetTheme(option.id)
                          else onToggleTheme?.()
                        }}
                        style={{
                          padding: 14,
                          borderRadius: 12,
                          border: `1px solid ${active ? 'var(--vx-cyan-line)' : 'var(--vx-border)'}`,
                          background: active ? 'var(--vx-cyan-soft)' : 'var(--vx-card-2)',
                          color: 'var(--vx-text)',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                        aria-pressed={active}
                      >
                        <span style={{ display: 'block', height: 58, borderRadius: 8, marginBottom: 10, border: '1px solid var(--vx-border)', background: option.preview }} />
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600 }}>
                          {option.title} {active && <Check size={14} style={{ color: 'var(--vx-cyan)' }} />}
                        </span>
                        <span style={{ display: 'block', marginTop: 3, fontSize: 11.5, color: 'var(--vx-muted)' }}>{option.desc}</span>
                      </button>
                    )
                  })}
                </div>
              </section>

              <section className="panel settings-card">
                <h2>Layout</h2>
                <p>Adjust spacing without changing any content.</p>
                <Row title="Compact spacing" desc="Tighter padding for smaller screens and dense work.">
                  <Toggle checked={prefs.compact} onChange={(value) => setPref('compact', value)} label="Compact spacing" />
                </Row>
                <Row title="Animations" desc="Entrance and hover motion across the workspace.">
                  <Toggle checked={prefs.animations} onChange={(value) => setPref('animations', value)} label="Animations" />
                </Row>
              </section>
            </>
          )}

          {activeSection === 'models' && (
            <>
              <section className="panel settings-card">
                <h2>VUX AI</h2>
                <p>One assistant for chat, code, images, and 3D. You never need to pick a provider.</p>
                <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 10, border: '1px solid var(--vx-cyan-line)', background: 'var(--vx-cyan-soft)' }}>
                    <span className="tool-icon" style={{ width: 36, height: 36, marginBottom: 0 }}><Bot size={18} /></span>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>VUX AI Assistant</div>
                      <div style={{ fontSize: 11.5, color: 'var(--vx-muted)' }}>Default for chat and code</div>
                    </div>
                    <span className="chip" style={{ marginLeft: 'auto' }}><span className="chip-dot" /> Active</span>
                  </div>
                  <div style={{ padding: 14, borderRadius: 10, border: '1px solid var(--vx-border)', background: 'var(--vx-card-2)', fontSize: 12.5, lineHeight: 1.6, color: 'var(--vx-text-2)' }}>
                    Answers are routed automatically to keep the workspace fast. If one engine is busy, VUX AI tries another without interrupting your work.
                  </div>
                </div>
              </section>

              <section className="panel settings-card">
                <h2>Capabilities</h2>
                <p>Choose which tools the assistant may use.</p>
                <Row title="Web search" desc="Look up current information when a question needs it.">
                  <Toggle checked={prefs.webSearch} onChange={(value) => setPref('webSearch', value)} label="Web search" />
                </Row>
                <Row title="Memory" desc="Remember facts you explicitly ask VUX AI to keep.">
                  <Toggle checked={prefs.memory} onChange={(value) => setPref('memory', value)} label="Memory" />
                </Row>
                <Row title="Image tool in chat" desc="Let chat create an image when you ask for one.">
                  <Toggle checked={prefs.imageTool} onChange={(value) => setPref('imageTool', value)} label="Image tool in chat" />
                </Row>
              </section>
            </>
          )}

          {activeSection === 'integrations' && (
            <>
              <section className="panel settings-card">
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <div>
                    <h2>Services</h2>
                    <p>Live status for the APIs this workspace uses.</p>
                  </div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={checkServices} disabled={checking}>
                    <RefreshCw size={14} style={checking ? { animation: 'vx-spin 0.8s linear infinite' } : undefined} /> {checking ? 'Checking…' : 'Check services'}
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 }}>
                  {services.map((service) => (
                    <div key={service.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 13, borderRadius: 10, border: '1px solid var(--vx-border)', background: 'var(--vx-card-2)' }}>
                      <span style={{ display: 'grid', placeItems: 'center', width: 32, height: 32, borderRadius: 8, border: '1px solid var(--vx-border)', background: 'var(--vx-card)', color: service.online ? 'var(--vx-success)' : 'var(--vx-warning)' }}>
                        {service.online ? <Check size={15} /> : <Plug size={15} />}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{service.name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--vx-muted)' }}>{service.desc}</div>
                      </div>
                      <span style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 600, color: service.online ? 'var(--vx-success)' : 'var(--vx-warning)' }}>
                        {service.online ? 'Online' : 'Limited'}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="field-help" style={{ marginTop: 10 }}>
                  Status is read from the workspace API. A limited service simply means a fallback will handle the request.
                </p>
              </section>

              <section className="panel settings-card">
                <h2>Data</h2>
                <p>During the preview, chats and settings stay in this browser.</p>
                <Row title="Clear chat history" desc="Remove saved threads from this device.">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      localStorage.removeItem('vux_chat_history')
                      localStorage.removeItem('vux_chat_sessions')
                      setHealth((value) => ({ ...(value || {}), cleared: Date.now() }))
                    }}
                  >
                    Clear history
                  </button>
                </Row>
                <Row title="Reset preferences" desc="Return appearance and workspace options to defaults.">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setPrefs(DEFAULT_PREFS)}>
                    Reset
                  </button>
                </Row>
              </section>
            </>
          )}

          {activeSection === 'shortcuts' && (
            <section className="panel settings-card">
              <h2>Keyboard shortcuts</h2>
              <p>These work across the workspace today.</p>
              <div style={{ marginTop: 14 }}>
                {SHORTCUTS.map((shortcut) => (
                  <div key={shortcut.action} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, padding: '12px 0', borderBottom: '1px solid var(--vx-border-soft)' }}>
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
          )}

          {activeSection === 'account' && (
            <>
              <section className="panel settings-card">
                <h2>Account</h2>
                <p>Preview access uses a username only. Email sign-in returns after the preview.</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 16 }}>
                  <span className="sb-avatar" style={{ width: 56, height: 56, fontSize: 22 }}>{String(username || 'V').charAt(0).toUpperCase()}</span>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 600 }}>{username || 'Developer'}</div>
                    <div style={{ fontSize: 12, color: 'var(--vx-muted)', marginTop: 2 }}>Local preview session</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
                  <span className="chip"><ShieldCheck size={12} style={{ color: 'var(--vx-success)' }} /> Stored on this device</span>
                  <span className="chip"><Check size={12} style={{ color: 'var(--vx-success)' }} /> No password needed</span>
                </div>
              </section>

              <section className="panel settings-card">
                <h2>Session</h2>
                <p>Signing out clears the preview session and local workspace keys.</p>
                <Row title="Log out" desc="You will return to the username screen.">
                  <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout} style={{ color: 'var(--vx-error)', borderColor: 'rgba(255,101,122,0.35)' }}>
                    <LogOut size={14} /> Log out
                  </button>
                </Row>
              </section>

              <section className="panel settings-card">
                <h2>About</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12, fontSize: 12.5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--vx-muted)' }}>Product</span><span>VUX AI Studio</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--vx-muted)' }}>Edition</span><span>Preview</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--vx-muted)' }}>Support</span><span>Help center</span></div>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
