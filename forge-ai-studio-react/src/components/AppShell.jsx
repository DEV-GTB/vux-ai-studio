import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Bell,
  Box,
  ChevronDown,
  CircleHelp,
  Command,
  House,
  Image as ImageIcon,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  PanelsTopLeft,
  Plus,
  Search,
  Settings as SettingsIcon,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'

export const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'chat', label: 'Chat', icon: MessageCircle },
  { id: 'studio', label: 'Studio', icon: PanelsTopLeft },
  { id: 'image', label: 'Image Generation', icon: ImageIcon },
  { id: 'object3d', label: '3D Object', icon: Box },
]

const PAGE_TITLES = {
  home: 'Home',
  chat: 'Chat',
  studio: 'Studio',
  image: 'Image Generation',
  object3d: '3D Object',
  settings: 'Settings',
  help: 'Help',
  'home-controller': 'Home Controller',
  vision: 'Live App Vision',
  terms: 'Terms',
  auth: 'Sign in',
  landing: 'Overview',
}

const COMMANDS = [
  ...NAV_ITEMS,
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
  { id: 'help', label: 'Help', icon: CircleHelp },
]

export function AppShell({
  currentPage,
  onNavigate,
  username,
  theme,
  onToggleTheme,
  onSetTheme,
  onLogout,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem('vux_sidebar_collapsed') === '1' } catch { return false }
  })
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [menu, setMenu] = useState('')
  const [notificationOpen, setNotificationOpen] = useState(false)
  const searchRef = useRef(null)
  const menuWrapRef = useRef(null)

  const title = PAGE_TITLES[currentPage] || 'Workspace'

  const results = useMemo(() => {
    const value = query.trim().toLowerCase()
    if (!value) return COMMANDS
    return COMMANDS.filter((command) => command.label.toLowerCase().includes(value))
  }, [query])

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen(true)
        setQuery('')
      }
      if (event.key === 'Escape') {
        setPaletteOpen(false)
        setMobileOpen(false)
        setMenu('')
        setNotificationOpen(false)
        searchRef.current?.blur()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (!menu && !notificationOpen) return undefined
    const onPointerDown = (event) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(event.target)) {
        setMenu('')
        setNotificationOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [menu, notificationOpen])

  useEffect(() => {
    setMobileOpen(false)
    setMenu('')
    setNotificationOpen(false)
  }, [currentPage])

  useEffect(() => {
    try { localStorage.setItem('vux_sidebar_collapsed', sidebarCollapsed ? '1' : '0') } catch { /* ignore */ }
  }, [sidebarCollapsed])

  const go = (page) => {
    setPaletteOpen(false)
    setMobileOpen(false)
    setQuery('')
    onNavigate(page)
  }

  const runFirstResult = () => {
    const first = results[0]
    if (first) go(first.id)
  }

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      {mobileOpen && <div className="sb-overlay" onClick={() => setMobileOpen(false)} aria-hidden="true" />}

      <aside className={`app-sidebar ${mobileOpen ? 'is-open' : ''} ${sidebarCollapsed ? 'is-collapsed' : ''}`} aria-label="Main navigation">
        <div className="sb-brand">
          <div className="sb-brand-mark">
            <img src="/vux-logo.png" alt="VUX AI" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="sb-brand-name">VUX</div>
            <div className="sb-brand-sub">AI Studio</div>
          </div>
          <button
            type="button"
            className="sb-collapse-btn"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? 'Open sidebar' : 'Close sidebar'}
            title={sidebarCollapsed ? 'Open sidebar' : 'Close sidebar'}
          >
            <PanelsTopLeft size={16} />
          </button>
          <button
            type="button"
            className="app-mobile-menu sb-mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sb-nav">
          <div className="sb-label">Workspace</div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = currentPage === item.id
            return (
              <button
                key={item.id}
                type="button"
                className={`sb-item ${active ? 'is-active' : ''}`}
                onClick={() => go(item.id)}
                aria-current={active ? 'page' : undefined}
              >
                <Icon aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="sb-footer">
          <button type="button" className={`sb-item ${currentPage === 'settings' ? 'is-active' : ''}`} onClick={() => go('settings')}>
            <SettingsIcon aria-hidden="true" />
            <span>Settings</span>
          </button>
          <button type="button" className={`sb-item ${currentPage === 'help' ? 'is-active' : ''}`} onClick={() => go('help')}>
            <CircleHelp aria-hidden="true" />
            <span>Help</span>
          </button>
          <div className="sb-divider" />
          <button type="button" className="sb-user" onClick={() => setMenu(menu === 'user' ? '' : 'user')}>
            <span className="sb-avatar" aria-hidden="true">{String(username || 'V').charAt(0).toUpperCase()}</span>
            <span style={{ minWidth: 0, flex: 1 }}>
              <span className="sb-user-name">{username || 'Developer'}</span>
              <span className="sb-user-role">Preview workspace</span>
            </span>
            <ChevronDown size={14} aria-hidden="true" />
          </button>
        </div>
      </aside>

      <div className="app-body">
        <header className="topbar">
          <button type="button" className="app-mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu size={18} />
          </button>
          <button
            type="button"
            className="tb-icon tb-sidebar-toggle"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? 'Open sidebar' : 'Close sidebar'}
            title={sidebarCollapsed ? 'Open sidebar' : 'Close sidebar'}
          >
            <PanelsTopLeft size={17} />
          </button>

          <div className="tb-crumbs">
            <span className="tb-parent">Workspace</span>
            <span className="tb-parent" aria-hidden="true">/</span>
            <strong>{title}</strong>
          </div>

          <div className="tb-search">
            <Search aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              placeholder="Search anything..."
              aria-label="Search workspace"
              onFocus={() => { setPaletteOpen(true); setQuery('') }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  if (results[0]) go(results[0].id)
                }
              }}
            />
            <span className="tb-kbd">Ctrl K</span>
          </div>

          <div className="tb-actions" ref={menuWrapRef}>
            <div className="tb-right-wrap">
              <button
                type="button"
                className="tb-icon tb-notify"
                aria-label="Notifications"
                onClick={() => { setNotificationOpen((open) => !open); setMenu('') }}
              >
                <Bell />
              </button>
              {notificationOpen && (
                <div className="tb-popover" role="dialog" aria-label="Notifications">
                  <div className="tb-popover-title">Notifications</div>
                  <div style={{ padding: '2px 4px 8px' }}>
                    <p style={{ fontSize: 12.5, color: 'var(--vx-text)' }}>Preview workspace is live</p>
                    <p style={{ fontSize: 11.5, color: 'var(--vx-muted)', marginTop: 2 }}>Chat, images, and 3D are online.</p>
                  </div>
                  <div style={{ height: 1, background: 'var(--vx-border-soft)', margin: '2px 6px' }} />
                  <div style={{ padding: '8px 4px 2px' }}>
                    <p style={{ fontSize: 12.5, color: 'var(--vx-text)' }}>Username access is active</p>
                    <p style={{ fontSize: 11.5, color: 'var(--vx-muted)', marginTop: 2 }}>Email sign-in returns after the preview.</p>
                  </div>
                </div>
              )}
            </div>

            <button type="button" className="btn btn-primary tb-new" onClick={() => go('studio')}>
              <Plus aria-hidden="true" />
              <span className="tb-new-label">New Project</span>
            </button>

            <div className="tb-right-wrap">
              <button
                type="button"
                className="tb-avatar"
                aria-label="Account menu"
                onClick={() => { setMenu(menu === 'user' ? '' : 'user'); setNotificationOpen(false) }}
              >
                {String(username || 'V').charAt(0).toUpperCase()}
              </button>
              {menu === 'user' && (
                <div className="tb-popover" role="menu">
                  <div className="tb-popover-title">{username || 'Developer'}</div>
                  <button type="button" className="tb-menu-item" role="menuitem" onClick={() => go('settings')}>
                    <SettingsIcon /> Settings
                  </button>
                  <button type="button" className="tb-menu-item" role="menuitem" onClick={onToggleTheme}>
                    {theme === 'dark' ? <Sun /> : <Moon />}
                    {theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  </button>
                  <button type="button" className="tb-menu-item" role="menuitem" onClick={() => go('help')}>
                    <CircleHelp /> Help center
                  </button>
                  <div style={{ height: 1, background: 'var(--vx-border-soft)', margin: '4px 6px' }} />
                  <button type="button" className="tb-menu-item is-danger" role="menuitem" onClick={onLogout}>
                    <LogOut /> Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="app-content" id="app-content">
          <div key={currentPage} className="page-enter" style={{ height: '100%', minWidth: 0 }}>
            {children}
          </div>
        </div>
      </div>

      {paletteOpen && (
        <div
          className="vx-fade"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 200,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            padding: '12vh 16px 16px',
            background: 'rgba(3, 8, 18, 0.66)',
            backdropFilter: 'blur(3px)',
          }}
          onMouseDown={(event) => { if (event.target === event.currentTarget) setPaletteOpen(false) }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            style={{
              width: 'min(560px, 100%)',
              overflow: 'hidden',
              border: '1px solid var(--vx-border)',
              borderRadius: 14,
              background: 'var(--vx-card)',
              boxShadow: 'var(--vx-shadow)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderBottom: '1px solid var(--vx-border)' }}>
              <Search size={17} style={{ color: 'var(--vx-muted)' }} />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') { event.preventDefault(); runFirstResult() }
                }}
                placeholder="Jump to a workspace or action..."
                aria-label="Command search"
                style={{ flex: 1, height: 28, border: 0, outline: 'none', background: 'transparent', color: 'var(--vx-text)', fontSize: 14 }}
              />
              <span className="tb-kbd" style={{ position: 'static' }}>Esc</span>
            </div>
            <div style={{ maxHeight: 320, overflowY: 'auto', padding: 8 }}>
              {results.length ? results.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="tb-menu-item"
                    onClick={() => go(item.id)}
                    style={{ padding: '11px 10px' }}
                  >
                    <Icon /> {item.label}
                  </button>
                )
              }) : (
                <p style={{ padding: 16, fontSize: 13, color: 'var(--vx-muted)' }}>No matching workspace.</p>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderTop: '1px solid var(--vx-border)', fontSize: 11, color: 'var(--vx-muted)' }}>
              <Command size={12} /> Tip: press Ctrl K anywhere
              <Sparkles size={12} style={{ marginLeft: 'auto', color: 'var(--vx-cyan)' }} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
