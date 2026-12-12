import { useState, useEffect, lazy, Suspense } from 'react'
import { Landing, Home, HomeController, Chat, Settings, Help, Username, Terms } from './pages'
import { AppShell } from './components/AppShell'
import AuthPage from './components/AuthPage'
import './index.css'
import './styles/app-ui.css'
import './components/auth.css'

// Heavy workspaces (code editor + WebGL) are loaded on demand so the initial
// page stays light and fast.
const Studio = lazy(() => import('./pages/Studio.jsx').then((module) => ({ default: module.Studio })))
const Image = lazy(() => import('./pages/Image.jsx').then((module) => ({ default: module.Image })))
const Object3D = lazy(() => import('./pages/Object3D.jsx').then((module) => ({ default: module.Object3D })))
const Vision = lazy(() => import('./features/live-app-vision/VisionWorkspace.jsx').then((module) => ({ default: module.VisionWorkspace })))

const AUTH_KEYS = [
  'vux_onboarded',
  'vux_username',
  'vux_vibe',
  'vux_auth_mode',
  'vux_local_session',
  'vux_local_since',
  'vux_supabase_token',
  'vux_supabase_refresh',
  'vux_supabase_expires_at',
]

function PageLoader() {
  const tips = [
    'Tip: press Ctrl + K to jump anywhere in the workspace.',
    'Try a different aspect ratio for a new composition.',
    'VUX AI can write code, create images, and build 3D objects.',
    'Your chats stay in this browser during the preview.',
    'Ask VUX AI to explain code before changing it.',
    'Open Studio to build with a live file workspace.',
  ]
  const [tipIndex, setTipIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => setTipIndex((prev) => (prev + 1) % tips.length), 3200)
    return () => clearInterval(interval)
  }, [tips.length])

  return (
    <div style={{ display: 'grid', placeItems: 'center', height: '100%', minHeight: '60vh', padding: 24 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, maxWidth: 380, textAlign: 'center' }}>
        <div className="sb-brand-mark" style={{ width: 58, height: 58 }}>
          <img src="/vux-logo.png" alt="VUX AI" />
        </div>
        <div style={{ fontSize: 13, color: 'var(--vx-text-2)' }}>Loading workspace…</div>
        <div style={{ display: 'flex', gap: 5 }}>
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: 'var(--vx-cyan)',
                animation: 'vx-bounce 1s infinite',
                animationDelay: `${dot * 120}ms`,
              }}
            />
          ))}
        </div>
        <p style={{ fontSize: 11.5, color: 'var(--vx-muted)' }}>{tips[tipIndex]}</p>
      </div>
    </div>
  )
}

function AuthCallback({ onSuccess }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const error = params.get('error_description') || params.get('error')
    if (error) {
      setFailed(true)
      return
    }
    const token = params.get('access_token')
    if (!token) {
      setFailed(true)
      return
    }
    localStorage.setItem('vux_supabase_token', token)
    const refresh = params.get('refresh_token')
    if (refresh) localStorage.setItem('vux_supabase_refresh', refresh)
    const expiresIn = Number(params.get('expires_in')) || 3600
    localStorage.setItem('vux_supabase_expires_at', String(Date.now() + expiresIn * 1000))
    localStorage.setItem('vux_onboarded', 'true')
    // Remove the token from the visible URL / browser history.
    window.history.replaceState({}, document.title, '/home')
    onSuccess()
  }, [])

  return failed ? <AuthPage /> : <PageLoader />
}

const PAGE_PATHS = {
  landing: '/',
  home: '/home',
  'home-controller': '/home-controller',
  chat: '/chat',
  studio: '/studio',
  image: '/image-generator',
  object3d: '/3d-object-generator',
  vision: '/live-app-vision',
  settings: '/settings',
  help: '/help',
  username: '/auth',
  terms: '/terms',
  auth: '/auth',
  'auth-callback': '/auth/callback',
}

const PATH_PAGES = {
  '/home': 'home',
  '/home-controller': 'home-controller',
  '/chat': 'chat',
  '/studio': 'studio',
  '/image-generator': 'image',
  '/image': 'image',
  '/3d-object-generator': 'object3d',
  '/object3d': 'object3d',
  '/live-app-vision': 'vision',
  '/vision': 'vision',
  '/settings': 'settings',
  '/help': 'help',
  '/login': 'auth',
  '/terms': 'terms',
  '/auth': 'auth',
  '/auth/callback': 'auth-callback',
}

function pageFromPath(pathname) {
  const normalizedPath = pathname.replace(/\/+$/, '').toLowerCase() || '/'
  return PATH_PAGES[normalizedPath] || null
}

function App() {
  const [currentPage, setCurrentPageState] = useState(() => {
    const pathPage = pageFromPath(window.location.pathname)
    if (pathPage) return pathPage
    return localStorage.getItem('vux_onboarded') ? 'home' : 'landing'
  })
  const [username, setUsername] = useState(localStorage.getItem('vux_username') || 'Developer')
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (!localStorage.getItem('vux_onboarded')) return false
    const expiresAt = Number(localStorage.getItem('vux_supabase_expires_at') || 0)
    if (expiresAt && Date.now() > expiresAt) {
      localStorage.removeItem('vux_onboarded')
      localStorage.removeItem('vux_supabase_token')
      localStorage.removeItem('vux_supabase_refresh')
      return false
    }
    return true
  })
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('vux_theme') || 'dark'
    return ['dark', 'light', 'rose', 'violet'].includes(saved) ? saved : 'dark'
  })

  useEffect(() => {
    document.documentElement.classList.remove('dark', 'light', 'theme-rose', 'theme-violet')
    if (theme === 'rose' || theme === 'violet') {
      document.documentElement.classList.add('dark', `theme-${theme}`)
    } else {
      document.documentElement.classList.add(theme)
    }
    localStorage.setItem('vux_theme', theme)
  }, [theme])

  const setCurrentPage = (page) => {
    setCurrentPageState(page)
    const path = PAGE_PATHS[page]
    if (path && window.location.pathname !== path) {
      window.history.pushState({}, '', path)
    }
  }

  useEffect(() => {
    const handlePopState = () => {
      const pathPage = pageFromPath(window.location.pathname)
      setCurrentPageState(pathPage || (isAuthenticated ? 'home' : 'landing'))
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [isAuthenticated])

  // Studio pages own the scroll container; jump back to the top when leaving them.
  useEffect(() => {
    const content = document.getElementById('app-content')
    if (content) content.scrollTop = 0
  }, [currentPage])

  const handleGetStarted = () => setCurrentPage('auth')
  const handleTerms = () => setCurrentPage('terms')

  const handleUsernameContinue = (value, vibe) => {
    setUsername(value)
    localStorage.setItem('vux_username', value)
    localStorage.setItem('vux_vibe', vibe)
    localStorage.setItem('vux_auth_mode', 'local')
    localStorage.setItem('vux_local_session', '1')
    localStorage.setItem('vux_local_since', new Date().toISOString())
    setIsAuthenticated(true)
    setCurrentPage('home')
    localStorage.setItem('vux_onboarded', 'true')
  }

  const handleLogout = () => {
    for (const key of AUTH_KEYS) localStorage.removeItem(key)
    setIsAuthenticated(false)
    setCurrentPageState('auth')
    window.history.pushState({}, '', '/auth')
  }

  const toggleTheme = () => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))
  const setThemeValue = (value) => {
    if (['dark', 'light', 'rose', 'violet'].includes(value)) setTheme(value)
  }

  const renderPage = () => {
    if (!isAuthenticated) {
      if (currentPage === 'username') return <Username onContinue={handleUsernameContinue} />
      if (currentPage === 'terms') return <Terms onBack={() => setCurrentPage('landing')} />
      if (currentPage === 'auth') {
        return (
          <AuthPage
            onSuccess={(value) => handleUsernameContinue(value, localStorage.getItem('vux_vibe') || 'Fast launch')}
          />
        )
      }
      if (currentPage === 'auth-callback') {
        return (
          <AuthCallback
            onSuccess={() => {
              setIsAuthenticated(true)
              setCurrentPage('home')
            }}
          />
        )
      }
      return <Landing onGetStarted={handleGetStarted} onTerms={handleTerms} />
    }

    switch (currentPage) {
      case 'home': return <Home setCurrentPage={setCurrentPage} username={username} />
      case 'home-controller': return <HomeController setCurrentPage={setCurrentPage} />
      case 'chat': return <Chat setCurrentPage={setCurrentPage} username={username} />
      case 'studio': return <Studio username={username} />
      case 'image': return <Image setCurrentPage={setCurrentPage} username={username} />
      case 'object3d': return <Object3D setCurrentPage={setCurrentPage} username={username} />
      case 'vision': return <Vision setCurrentPage={setCurrentPage} username={username} />
      case 'settings': return <Settings setCurrentPage={setCurrentPage} username={username} theme={theme} onToggleTheme={toggleTheme} onSetTheme={setThemeValue} />
      case 'help': return <Help setCurrentPage={setCurrentPage} username={username} />
      case 'terms': return <Terms onBack={() => setCurrentPage('home')} />
      case 'auth': return <AuthPage onSuccess={(value) => handleUsernameContinue(value, 'Fast launch')} />
      case 'auth-callback': return <AuthPage onSuccess={(value) => handleUsernameContinue(value, 'Fast launch')} />
      default: return <Home setCurrentPage={setCurrentPage} username={username} />
    }
  }

  if (!isAuthenticated) return renderPage()

  return (
    <AppShell
      currentPage={currentPage}
      onNavigate={setCurrentPage}
      username={username}
      theme={theme}
      onToggleTheme={toggleTheme}
      onSetTheme={setThemeValue}
      onLogout={handleLogout}
    >
      <Suspense fallback={<PageLoader />}>{renderPage()}</Suspense>
    </AppShell>
  )
}

export default App
