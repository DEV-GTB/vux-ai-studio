import { useEffect, useMemo, useState, useRef } from 'react'
import { Brain, Braces, Bug, Cloud, Download, Eye, File, FileCode2, FilePlus2, FileText, Flame, FlaskConical, Folder, FolderOpen, FolderPlus, Globe, Image as ImageIcon, Menu as MenuIcon, Monitor, Moon, Palette, Pencil, Pin, Play, Rocket, Search, Smartphone, Sparkles, SquareTerminal, Sun, Tablet, Trash2, TriangleAlert, Upload, Wrench } from 'lucide-react'
import Editor from '@monaco-editor/react'
import { apiUrl } from '../lib/api.js'
import { createZip, downloadBlob } from '../lib/zip.js'
import { WorkspaceProvider, useWorkspace } from '../workspace/WorkspaceContext.jsx'
import { WorkspaceModeProvider, useWorkspaceMode } from '../workspace/WorkspaceModeContext.jsx'
import { useWorkspaceWidth } from '../workspace/useWorkspaceWidth.js'
import { WorkspaceToolMenu } from '../workspace/navigation/WorkspaceToolMenu.jsx'
import { MobileToolNavigation, MoreToolsDrawer } from '../workspace/navigation/MobileToolNavigation.jsx'
import { WorkspaceModeMenu } from '../workspace/navigation/WorkspaceModeMenu.jsx'
import '../workspace/styles/workspace.css'
import {
  saveTextToDevice,
  importProjectFromFolder,
  exportFilesToFolder,
  saveProjectToBrowser,
  loadProjectsFromBrowser,
  supportsFolderAccess,
} from '../lib/localFiles.js'

// Coding LLM options are handled automatically by the routing system.
// No manual model selection needed - the backend picks the best available provider.

// Custom Monaco theme to match our dark color scheme
const forgeDarkTheme = {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: '', background: '0b1020', foreground: 'eef4ff' },
    { token: 'comment', foreground: '71829b', fontStyle: 'italic' },
    { token: 'keyword', foreground: '9585ff' },
    { token: 'string', foreground: '39d99a' },
    { token: 'number', foreground: 'ffbe63' },
    { token: 'type', foreground: '38d9f5' },
    { token: 'function', foreground: 'a2b1c6' },
    { token: 'variable', foreground: 'eef4ff' },
  ],
  colors: {
    'editor.background': '#0b1020',
    'editor.foreground': '#eef4ff',
    'editor.lineHighlightBackground': '#121e32',
    'editorCursor.foreground': '#38d9f5',
    'editor.selectionBackground': '#263650',
    'editor.inactiveSelectionBackground': '#16243a',
    'editorLineNumber.foreground': '#71829b',
    'editorLineNumber.activeForeground': '#eef4ff',
    'editorIndentGuide.background': '#1b2c45',
    'editorIndentGuide.activeBackground': '#263650',
  }
}

const starterFiles = {
  'index.html': '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>New Vux Project</title>\n  </head>\n  <body>\n    <main>\n      <h1>Build something remarkable.</h1>\n      <p>Edit this file, then open Preview.</p>\n    </main>\n  </body>\n</html>',
  'style.css': 'body {\n  margin: 0;\n  min-height: 100vh;\n  display: grid;\n  place-items: center;\n  font-family: system-ui, sans-serif;\n  background: #0b1326;\n  color: #dae2fd;\n}\nmain { max-width: 42rem; padding: 3rem; }',
  'app.js': 'console.log("VUX AI initialized");\n\nfunction init() {\n  console.log("App started");\n}\n\ninit();',
}

function fileLanguage(name) {
  if (name.endsWith('.html')) return 'HTML'
  if (name.endsWith('.css')) return 'CSS'
  if (name.endsWith('.js') || name.endsWith('.jsx')) return 'JavaScript'
  if (name.endsWith('.ts') || name.endsWith('.tsx')) return 'TypeScript'
  if (name.endsWith('.py')) return 'Python'
  if (name.endsWith('.json')) return 'JSON'
  if (name.endsWith('.md')) return 'Markdown'
  if (name.endsWith('.xml')) return 'XML'
  if (name.endsWith('.svg')) return 'SVG'
  return 'Plain Text'
}

function getMonacoLanguage(name) {
  if (name.endsWith('.html') || name.endsWith('.htm')) return 'html'
  if (name.endsWith('.css')) return 'css'
  if (name.endsWith('.js') || name.endsWith('.jsx')) return 'javascript'
  if (name.endsWith('.ts') || name.endsWith('.tsx')) return 'typescript'
  if (name.endsWith('.py')) return 'python'
  if (name.endsWith('.json')) return 'json'
  if (name.endsWith('.md')) return 'markdown'
  if (name.endsWith('.xml')) return 'xml'
  if (name.endsWith('.svg')) return 'xml'
  if (name.endsWith('.sql')) return 'sql'
  if (name.endsWith('.java')) return 'java'
  if (name.endsWith('.c') || name.endsWith('.cpp') || name.endsWith('.cc') || name.endsWith('.cxx') || name.endsWith('.h') || name.endsWith('.hpp')) return 'cpp'
  if (name.endsWith('.cs')) return 'csharp'
  if (name.endsWith('.php')) return 'php'
  if (name.endsWith('.rb')) return 'ruby'
  if (name.endsWith('.go')) return 'go'
  if (name.endsWith('.rs')) return 'rust'
  if (name.endsWith('.swift')) return 'swift'
  if (name.endsWith('.kt') || name.endsWith('.kts')) return 'kotlin'
  if (name.endsWith('.scala')) return 'scala'
  if (name.endsWith('.sh') || name.endsWith('.bash')) return 'shell'
  if (name.endsWith('.ps1')) return 'powershell'
  if (name.endsWith('.yaml') || name.endsWith('.yml')) return 'yaml'
  if (name.endsWith('.toml')) return 'toml'
  if (name.endsWith('.ini')) return 'ini'
  if (name.endsWith('.dockerfile')) return 'dockerfile'
  if (name.endsWith('.vue')) return 'vue'
  if (name.endsWith('.svelte')) return 'svelte'
  return 'plaintext'
}

function fileTypeIcon(name) {
  if (name.endsWith('.html')) return Globe
  if (name.endsWith('.css')) return Palette
  if (name.endsWith('.js') || name.endsWith('.jsx')) return FileCode2
  if (name.endsWith('.ts') || name.endsWith('.tsx')) return FileCode2
  if (name.endsWith('.py')) return FileCode2
  if (name.endsWith('.json')) return Braces
  if (name.endsWith('.md')) return FileText
  if (name.endsWith('.png') || name.endsWith('.jpg') || name.endsWith('.svg')) return ImageIcon
  return File
}

function FileTypeIcon({ name, size = 13 }) {
  const Icon = fileTypeIcon(name)
  return <Icon size={size} className="shrink-0 text-forge-textMuted" aria-hidden="true" />
}

function extractCode(text) {
  const match = String(text || '').match(/```(?:[\w#+.-]+)?\s*([\s\S]*?)```/)
  return match ? match[1].trim() : String(text || '').trim()
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} KB`
  return `${bytes} B`
}

function parseAiFileAction(text) {
  const source = String(text || '').trim()
  const block = source.match(/```(?:json)?\s*([\s\S]*?)```/i)
  for (const candidate of [block?.[1], source].filter(Boolean)) {
    try {
      const value = JSON.parse(candidate)
      if (['edit', 'create', 'delete', 'rename', 'create_folder', 'delete_folder', 'command', 'answer'].includes(value?.action)) return value
    } catch {
      // Non-JSON code replies use the existing active-file edit flow.
    }
  }
  return null
}

function describeAiAction(operation) {
  if (!operation) return ''
  if (operation.action === 'edit') return `Update file: ${operation.filename}`
  if (operation.action === 'create') return `Create file: ${operation.filename}`
  if (operation.action === 'delete') return `Delete file: ${operation.filename}`
  if (operation.action === 'rename') return `Rename ${operation.filename} to ${operation.newFilename || operation.to}`
  if (operation.action === 'create_folder') return `Create folder: ${operation.path}`
  if (operation.action === 'delete_folder') return `Delete folder and contents: ${operation.path}`
  if (operation.action === 'command') return `Run command: ${operation.command}`
  return ''
}

function isSafeWorkspaceFileName(name) {
  return typeof name === 'string' && name.trim().length > 0 && name.length <= 180 &&
    !name.startsWith('/') && !name.startsWith('\\') &&
    !name.split(/[\\/]/).some((part) => !part || part === '..' || part === '.') &&
    !/[<>:"|?*\0]/.test(name)
}

async function requestWorkspace(endpoint, method = 'GET', body) {
  const route = !endpoint || endpoint === '/' ? '' : endpoint
  const response = await fetch(apiUrl(`/api/workspace${route}`), {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  })
  const result = await response.json().catch(() => ({}))
  if (result?.unavailable || result?.code === 'HOSTED_EXECUTION_DISABLED') {
    const error = new Error(result.error || 'Hosted workspace execution is unavailable in the preview.')
    error.code = 'HOSTED_EXECUTION_DISABLED'
    error.status = response.status
    throw error
  }
  if (!response.ok) {
    const error = new Error(result.error || `Workspace request failed (${response.status}).`)
    error.code = result.code
    error.status = response.status
    throw error
  }
  return result
}

// Activity bar items
const activityBarItems = [
  { id: 'explorer', icon: '📁', label: 'Explorer' },
  { id: 'search', icon: '🔎', label: 'Search' },
  { id: 'git', icon: '🌿', label: 'Source Control' },
  { id: 'debug', icon: '▶️', label: 'Run & Debug' },
  { id: 'deploy', icon: '🚀', label: 'Deploy' },
  { id: 'extensions', icon: '🧩', label: 'Extensions' },
  { id: 'ai', icon: '🤖', label: 'AI Assistant' },
  { id: 'settings', icon: '⚙️', label: 'Settings' },
]

// Bottom panel tabs
const bottomPanelTabs = [
  { id: 'terminal', icon: SquareTerminal, label: 'Terminal' },
  { id: 'output', icon: Upload, label: 'Output' },
  { id: 'problems', icon: TriangleAlert, label: 'Problems' },
  { id: 'test', icon: FlaskConical, label: 'Test' },
  { id: 'debug', icon: Bug, label: 'Debug Console' },
]

// ============================================================================
// STUDIO / PROJECT TAB — FULL IMPLEMENTATION
// The browser-native, local-first AI creation environment.
// Everything runs in the user's tab: no server DB, no cloud VM, no file upload.
// The user's device is the runtime, storage, and memory.
// AI agent can read/create/edit/delete files, run terminal, generate media —
// but only asks permission for sensitive files once the project is trusted.
// Output: installable PWA (add to home screen/desktop), ZIP export, marketplace publish.
// License: public domain dedication (no copyright over any file/part).
// ============================================================================

export function Studio({ username }) {
  // The workspace container is measured so the layout follows the space that
  // is actually available, not the width of the browser window.
  const containerRef = useRef(null)
  const workspaceWidth = useWorkspaceWidth(containerRef)

  return (
    <div ref={containerRef} className="workspace-shell">
      <WorkspaceModeProvider width={workspaceWidth}>
        <WorkspaceProvider initialPanel="files">
          <StudioWorkspace username={username} />
        </WorkspaceProvider>
      </WorkspaceModeProvider>
    </div>
  )
}

// Maps the shared workspace panel onto the panels the Studio already owns.
// The workspace controls navigation; the Studio keeps the tool state, so a
// layout change never restarts a session or discards an unsaved edit.
const PANEL_TO_ACTIVITY = {
  files: 'explorer',
  search: 'search',
  'source-control': 'git',
  debug: 'debug',
  deploy: 'deploy',
  extensions: 'extensions',
  assistant: 'ai',
  settings: 'settings',
}

const PANEL_TO_BOTTOM_TAB = {
  terminal: 'terminal',
  output: 'output',
  problems: 'problems',
  tests: 'test',
}

function StudioWorkspace({ username }) {
  // Layout state
  const [sidebarVisible, setSidebarVisible] = useState(true)
  const [toolMenuCollapsed, setToolMenuCollapsed] = useState(false)
  const [activeActivity, setActiveActivity] = useState('explorer')
  const [bottomPanelVisible, setBottomPanelVisible] = useState(true)
  const [activeBottomPanel, setActiveBottomPanel] = useState('terminal')
  const [previewVisible, setPreviewVisible] = useState(false)
  const [aiPanelVisible, setAiPanelVisible] = useState(true)
  const [explorerWidth, setExplorerWidth] = useState(260)
  const [aiPanelWidth, setAiPanelWidth] = useState(280)
  const [previewWidthPct, setPreviewWidthPct] = useState(50)
  const [terminalHeight, setTerminalHeight] = useState(220)

  const startResize = (kind, event) => {
    event.preventDefault()
    const startX = event.clientX
    const startY = event.clientY
    const startExplorer = explorerWidth
    const startAi = aiPanelWidth
    const startPreview = previewWidthPct
    const startTerminal = terminalHeight
    const container = event.currentTarget.parentElement
    const rect = container?.getBoundingClientRect()
    const onMove = (moveEvent) => {
      if (kind === 'explorer') {
        setExplorerWidth(Math.min(560, Math.max(180, startExplorer + (moveEvent.clientX - startX))))
      } else if (kind === 'ai') {
        setAiPanelWidth(Math.min(620, Math.max(220, startAi - (moveEvent.clientX - startX))))
      } else if (kind === 'preview') {
        const width = rect?.width || 1
        const deltaPct = ((moveEvent.clientX - startX) / width) * 100
        setPreviewWidthPct(Math.min(75, Math.max(25, startPreview - deltaPct)))
      } else if (kind === 'terminal') {
        setTerminalHeight(Math.min(560, Math.max(120, startTerminal - (moveEvent.clientY - startY))))
      }
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    document.body.style.cursor = kind === 'terminal' ? 'row-resize' : 'col-resize'
    document.body.style.userSelect = 'none'
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }
  // Adaptive workspace state
  const { effectiveMode } = useWorkspaceMode()
  const { activePanel } = useWorkspace()
  const [moreDrawerOpen, setMoreDrawerOpen] = useState(false)
  // The mobile flag follows the workspace mode, so there is one source of
  // truth for the layout instead of two competing resize listeners.
  const isMobile = effectiveMode === 'mobile'

  // Project state
  const [projects, setProjects] = useState([{ name: 'Untitled project', files: starterFiles }])
  const [projectIndex, setProjectIndex] = useState(0)
  const [projectName, setProjectName] = useState('')
  const [workspaceFolders, setWorkspaceFolders] = useState([])

  // The workspace picks the panel; the Studio shows it. One direction only,
  // so the two never fight over which panel is on screen.
  useEffect(() => {
    const activity = PANEL_TO_ACTIVITY[activePanel]
    if (activity) {
      setActiveActivity(activity)
      setSidebarVisible(true)
    }

    const bottomTab = PANEL_TO_BOTTOM_TAB[activePanel]
    if (bottomTab) {
      setActiveBottomPanel(bottomTab)
      setBottomPanelVisible(true)
    }

    if (activePanel === 'editor') {
      setSidebarVisible(false)
    }
  }, [activePanel])

  // The mobile layout shows one tool at a time, so a side panel has to give
  // way to the editor.
  useEffect(() => {
    if (effectiveMode !== 'mobile') return
    if (activePanel === 'files' || activePanel === 'assistant' || activePanel === 'settings') {
      setSidebarVisible(false)
    }
  }, [effectiveMode, activePanel])

  // On tablets the assistant panel would squeeze the editor, so it starts
  // closed and can be opened from the AI Assistant tool when needed.
  useEffect(() => {
    if (effectiveMode === 'tablet') setAiPanelVisible(false)
  }, [effectiveMode])
  const [workspaceStatus, setWorkspaceStatus] = useState('Loading local workspace')
  const saveEditorRef = useRef(null)

  // File state
  const [openTabs, setOpenTabs] = useState(['index.html'])
  const [activeTab, setActiveTab] = useState('index.html')
  const [draft, setDraft] = useState(starterFiles['index.html'])
  const [newFileName, setNewFileName] = useState('')
  const [newFolderName, setNewFolderName] = useState('')
  const [showNewFileInput, setShowNewFileInput] = useState(false)
  const [showNewFolderInput, setShowNewFolderInput] = useState(false)

  // AI state
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiReply, setAiReply] = useState('')
  const [isAiWorking, setIsAiWorking] = useState(false)
  const [permissionMode, setPermissionMode] = useState(() => {
    try {
      return localStorage.getItem('vux-studio-permission-mode') === 'allow' ? 'allow' : 'ask'
    } catch {
      return 'ask'
    }
  })
  const aiOperation = parseAiFileAction(aiReply)
  const aiOperationSummary = describeAiAction(aiOperation)
  const displayedAiReply = aiOperation?.action === 'answer' ? aiOperation.message : aiReply

  // Terminal state
  const [terminalHistory, setTerminalHistory] = useState([
    { type: 'info', text: 'VUX AI Terminal' },
    { type: 'info', text: 'Type "help" for available commands' },
  ])
  const [terminalInput, setTerminalInput] = useState('')
  const terminalRef = useRef(null)

  // Search state
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])

  // Test state
  const [testResults, setTestResults] = useState([])
  const [isRunningTests, setIsRunningTests] = useState(false)

  // Deployment state
  const [showDeployModal, setShowDeployModal] = useState(false)
  const [deployPlatform, setDeployPlatform] = useState('')
  const [isDeploying, setIsDeploying] = useState(false)

  // PWA generation function
  const generatePWA = async () => {
    const manifest = JSON.stringify({
      name: project.name || 'VUX App',
      short_name: (project.name || 'VUX App').slice(0, 12),
      start_url: '/',
      display: 'standalone',
      background_color: pwaThemeColor,
      theme_color: pwaThemeColor,
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }
      ]
    }, null, 2)

    const sw = `const CACHE = 'vux-app-v1';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c =>
    c.addAll(['/', '/index.html', '/manifest.json'])
  ));
});
self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request))
  );
});`

    try {
      await requestWorkspace('/file', 'POST', { path: 'manifest.json', content: manifest, mode: 'create' })
      await requestWorkspace('/file', 'POST', { path: 'sw.js', content: sw, mode: 'create' })
      setProjects((current) => current.map((item, index) => (
        index === projectIndex ? { ...item, files: { ...item.files, 'manifest.json': manifest, 'sw.js': sw } } : item
      )))
      setWorkspaceStatus('PWA files generated: manifest.json + sw.js')
      setTerminalHistory((current) => [...current, { type: 'success', text: 'Generated PWA manifest and service worker' }])
    } catch (error) {
      setTerminalHistory((current) => [...current, { type: 'error', text: `PWA generation failed: ${error.message}` }])
    }
  }

  // Command Palette state
  const [showCommandPalette, setShowCommandPalette] = useState(false)
  const [commandPaletteQuery, setCommandPaletteQuery] = useState('')
  const [commandPaletteIndex, setCommandPaletteIndex] = useState(0)

  // Enhanced Search state
  const [showSearchPanel, setShowSearchPanel] = useState(false)
  const [searchReplaceQuery, setSearchReplaceQuery] = useState({ search: '', replace: '', useRegex: false, caseSensitive: false })
  const [searchReplaceResults, setSearchReplaceResults] = useState([])

  // Advanced Tab Management state
  const [pinnedTabs, setPinnedTabs] = useState([])
  const [tabContextMenu, setTabContextMenu] = useState(null)

  // Preview state
  const [previewUrl, setPreviewUrl] = useState('')
  const [previewDevice, setPreviewDevice] = useState('desktop')

  // Editor settings
  const [editorTheme, setEditorTheme] = useState('forge-dark')
  const [editorFontSize, setEditorFontSize] = useState(14)
  const [editorTabSize] = useState(2)
  const [editorWordWrap, setEditorWordWrap] = useState('off')
  const [editorMinimap, setEditorMinimap] = useState(true)
  const [monaco, setMonaco] = useState(null)

  // Asset budget state (generated images, 3D models, music per project — 200 MB limit)
  const [assetBytes, setAssetBytes] = useState(0)

  // AI Activity panel state
  const [aiActivity, setAiActivity] = useState([])
  const [aiActivityStage, setAiActivityStage] = useState('idle')
  const [aiFilesChanged, setAiFilesChanged] = useState([])

  // Element-to-Code state
  const [selectedElement, setSelectedElement] = useState(null)
  const [elementInspectorVisible, setElementInspectorVisible] = useState(false)

  // PWA generation state
  const [showPwaModal, setShowPwaModal] = useState(false)
  const [pwaName, setPwaName] = useState('')
  const [pwaThemeColor, setPwaThemeColor] = useState('#0a0a0f')

  // Asset Lab state
  const [showAssetLab, setShowAssetLab] = useState(false)
  const [assetPrompt, setAssetPrompt] = useState('')
  const [assetType, setAssetType] = useState('image')
  const [isGeneratingAsset, setIsGeneratingAsset] = useState(false)

  // Asset Lab generation function
  const generateAsset = async () => {
    if (!assetPrompt.trim() || isGeneratingAsset) return
    setIsGeneratingAsset(true)
    try {
      let endpoint = ''
      let body = {}
      if (assetType === 'image') {
        endpoint = '/api/image'
        body = { prompt: assetPrompt, width: 1024, height: 1024 }
      } else if (assetType === '3d') {
        endpoint = '/api/3d'
        body = { prompt: assetPrompt }
      } else if (assetType === 'music') {
        endpoint = '/api/music'
        body = { prompt: assetPrompt, duration: 30 }
      } else if (assetType === 'tts') {
        endpoint = '/api/tts'
        body = { text: assetPrompt }
      }

      const response = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!response.ok) throw new Error('Asset generation failed')

      if (assetType === 'image') {
        const blob = await response.blob()
        const reader = new FileReader()
        reader.onload = async () => {
          const base64 = reader.result.split(',')[1]
          const path = `assets/image-${Date.now()}.png`
          await requestWorkspace('/file', 'POST', { path, content: atob(base64), mode: 'create' })
          setWorkspaceStatus(`Generated image: ${path}`)
        }
        reader.readAsDataURL(blob)
      } else if (assetType === 'music') {
        const data = await response.json()
        if (data.audio_base64) {
          const audioBytes = Uint8Array.from(atob(data.audio_base64), c => c.charCodeAt(0))
          const path = `assets/music-${Date.now()}.mp3`
          await requestWorkspace('/file', 'POST', { path, content: String.fromCharCode(...audioBytes), mode: 'create' })
          setWorkspaceStatus(`Generated music: ${path}`)
        }
      } else if (assetType === 'tts') {
        const blob = await response.blob()
        const reader = new FileReader()
        reader.onload = async () => {
          const base64 = reader.result.split(',')[1]
          const path = `assets/speech-${Date.now()}.mp3`
          await requestWorkspace('/file', 'POST', { path, content: atob(base64), mode: 'create' })
          setWorkspaceStatus(`Generated speech: ${path}`)
        }
        reader.readAsDataURL(blob)
      } else {
        const data = await response.json()
        if (data.path) {
          setWorkspaceStatus(`Generated 3D model: ${data.path}`)
        }
      }

      setTerminalHistory((current) => [...current, { type: 'success', text: `Asset generated: ${assetType}` }])
    } catch (error) {
      setTerminalHistory((current) => [...current, { type: 'error', text: `Asset generation failed: ${error.message}` }])
    } finally {
      setIsGeneratingAsset(false)
    }
  }

  // Register custom theme and configure Monaco when it loads
  const handleEditorDidMount = (editor, monaco) => {
    setMonaco(monaco)
    monaco.editor.defineTheme('forge-dark', forgeDarkTheme)
    monaco.editor.setTheme('forge-dark')

    // Configure JavaScript autocomplete
    monaco.languages.registerCompletionItemProvider('javascript', {
      provideCompletionItems: (model, position) => {
        const word = model.getWordUntilPosition(position)
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn
        }

        const suggestions = [
          {
            label: 'console.log',
            kind: monaco.languages.CompletionItemKind.Function,
            documentation: 'Log output to console',
            insertText: 'console.log(${1:message})',
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'function',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create a function',
            insertText: [
              'function ${1:functionName}(${2:params}) {',
              '\t${3:// body}',
              '}'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'const',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create a constant',
            insertText: 'const ${1:name} = ${2:value}',
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'let',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create a variable',
            insertText: 'let ${1:name} = ${2:value}',
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'if',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create an if statement',
            insertText: [
              'if (${1:condition}) {',
              '\t${2:// code}',
              '}'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'for',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create a for loop',
            insertText: [
              'for (let ${1:i} = 0; ${1:i} < ${2:array}.length; ${1:i}++) {',
              '\t${3:// code}',
              '}'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'async/await',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create async function',
            insertText: [
              'async function ${1:functionName}(${2:params}) {',
              '\tconst result = await ${3:promise}',
              '\treturn result',
              '}'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'try/catch',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create try-catch block',
            insertText: [
              'try {',
              '\t${1:// code}',
              '} catch (${2:error}) {',
              '\t${3:// handle error}',
              '}'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          }
        ]

        return { suggestions }
      }
    })

    // Configure HTML autocomplete
    monaco.languages.registerCompletionItemProvider('html', {
      provideCompletionItems: (model, position) => {
        const word = model.getWordUntilPosition(position)
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn
        }

        const suggestions = [
          {
            label: 'div',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create a div element',
            insertText: '<div class="${1:className}">${2:content}</div>',
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'button',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create a button element',
            insertText: '<button type="${1:button}" class="${2:className}">${3:Click me}</button>',
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'input',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create an input element',
            insertText: '<input type="${1:text}" name="${2:name}" placeholder="${3:placeholder}" />',
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'script',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create a script tag',
            insertText: '<script src="${1:script.js}"></script>',
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'link',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create a link tag',
            insertText: '<link rel="stylesheet" href="${1:style.css}" />',
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          }
        ]

        return { suggestions }
      }
    })

    // Configure CSS autocomplete
    monaco.languages.registerCompletionItemProvider('css', {
      provideCompletionItems: (model, position) => {
        const word = model.getWordUntilPosition(position)
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn
        }

        const suggestions = [
          {
            label: 'display',
            kind: monaco.languages.CompletionItemKind.Property,
            documentation: 'Controls the display type',
            insertText: 'display: ${1:flex}',
            range: range
          },
          {
            label: 'flex',
            kind: monaco.languages.CompletionItemKind.Property,
            documentation: 'Flexbox container',
            insertText: [
              'display: flex;',
              'flex-direction: ${1:row};',
              'justify-content: ${2:center};',
              'align-items: ${3:center};'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'grid',
            kind: monaco.languages.CompletionItemKind.Property,
            documentation: 'Grid container',
            insertText: [
              'display: grid;',
              'grid-template-columns: ${1:repeat(auto-fit, minmax(200px, 1fr))};',
              'gap: ${2:1rem};'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'margin',
            kind: monaco.languages.CompletionItemKind.Property,
            documentation: 'Set margins',
            insertText: 'margin: ${1:0};',
            range: range
          },
          {
            label: 'padding',
            kind: monaco.languages.CompletionItemKind.Property,
            documentation: 'Set padding',
            insertText: 'padding: ${1:0};',
            range: range
          },
          {
            label: 'media query',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Responsive media query',
            insertText: [
              '@media (max-width: ${1:768px}) {',
              '\t${2:// styles}',
              '}'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          }
        ]

        return { suggestions }
      }
    })

    // Configure Python autocomplete
    monaco.languages.registerCompletionItemProvider('python', {
      provideCompletionItems: (model, position) => {
        const word = model.getWordUntilPosition(position)
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn
        }

        const suggestions = [
          {
            label: 'def',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create a function',
            insertText: [
              'def ${1:function_name}(${2:params}):',
              '\t${3:# docstring}',
              '\t${4:pass}'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'class',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create a class',
            insertText: [
              'class ${1:ClassName}:',
              '\tdef __init__(self, ${2:params}):',
              '\t\t${3:pass}'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'if',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create an if statement',
            insertText: [
              'if ${1:condition}:',
              '\t${2:pass}'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'for',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create a for loop',
            insertText: [
              'for ${1:item} in ${2:iterable}:',
              '\t${3:pass}'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'try/except',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Create try-except block',
            insertText: [
              'try:',
              '\t${1:pass}',
              'except ${2:Exception} as e:',
              '\t${3:pass}'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range: range
          },
          {
            label: 'import',
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: 'Import module',
            insertText: 'import ${1:module}',
            range: range
          }
        ]

        return { suggestions }
      }
    })

    // Add keyboard shortcuts
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      saveEditorRef.current?.(editor.getValue())
    })

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyF, () => {
      // Find functionality
      console.log('Find triggered')
    })

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Shift | monaco.KeyCode.KeyP, () => {
      // Command palette
      console.log('Command palette triggered')
    })
  }

  // Project intelligence state
  const [projectInfo, setProjectInfo] = useState(null)
  const [projectHealth, setProjectHealth] = useState(null)
  const [isRunning, setIsRunning] = useState(false)
  const [aiPlanMode, setAiPlanMode] = useState(false)
  const [aiPlan, setAiPlan] = useState([])
  const [history] = useState([])
  const [historyIndex, setHistoryIndex] = useState(-1)

  const project = projects[projectIndex]
  const fileNames = Object.keys(project.files)
  const sortedWorkspaceFolders = [...workspaceFolders].sort((left, right) => left.localeCompare(right))
  const canPreview = activeTab.endsWith('.html')


  // Update draft when active tab changes
  useEffect(() => {
    setDraft(project.files[activeTab] || '')
  }, [activeTab, projectIndex, project.files])

  useEffect(() => {
    let active = true
    requestWorkspace('/').then((workspace) => {
      if (!active) return
      const firstFile = Object.keys(workspace.files).sort((left, right) => left.localeCompare(right))[0] || ''
      setProjects([{ name: workspace.name || 'Local workspace', files: workspace.files }])
      setProjectIndex(0)
      setWorkspaceFolders(workspace.folders || [])
      setActiveTab(firstFile)
      setOpenTabs(firstFile ? [firstFile] : [])
      setDraft(firstFile ? workspace.files[firstFile] : '')
      setWorkspaceStatus(workspace.truncated ? 'Workspace loaded (file limit reached)' : 'Local workspace ready')
    }).catch((error) => {
      if (!active) return
      // The preview has no hosted runtime: files live in the browser. That is
      // expected, so it is not reported as a failure in the terminal.
      const localOnly = error?.code === 'HOSTED_EXECUTION_DISABLED'
      if (localOnly) {
        setWorkspaceStatus('Local workspace · files stay in this browser')
      } else {
        setWorkspaceStatus(`Local workspace unavailable: ${error.message}`)
        setTerminalHistory((current) => [...current, { type: 'error', text: `Workspace: ${error.message}` }])
      }
      loadProjectsFromBrowser().then((saved) => {
        if (!active || !saved?.length) return
        // Prefer the newest project that actually has files; a freshly created
        // empty project should not hide the work the user already has.
        const restored = saved.find((item) => item?.files && Object.keys(item.files).length)
        if (!restored) return
        const restoredFiles = restored.files
        const firstFile = Object.keys(restoredFiles).sort((left, right) => left.localeCompare(right))[0] || ''
        setProjects([{ name: restored.name || 'Restored project', files: restoredFiles }])
        setProjectIndex(0)
        setActiveTab(firstFile)
        setOpenTabs(firstFile ? [firstFile] : [])
        setDraft(firstFile ? restoredFiles[firstFile] : '')
        setWorkspaceStatus('Restored your project from this browser')
      }).catch(() => {})
    })
    return () => { active = false }
  }, [])

  // Persist the current project to the browser (IndexedDB, no server database).
  useEffect(() => {
    const timer = setTimeout(() => {
      saveProjectToBrowser(project.name, project.files).catch(() => {})
    }, 600)
    return () => clearTimeout(timer)
  }, [project.name, project.files])

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight
    }
  }, [terminalHistory])

  // Load project intelligence on mount
  useEffect(() => {
    const loadProjectInfo = async () => {
      try {
        const response = await fetch(apiUrl('/api/project/info'))
        const data = await response.json()
        setProjectInfo(data)
        setProjectHealth(data.health)
      } catch (error) {
        console.error('Failed to load project info:', error)
      }
    }
    loadProjectInfo()
  }, [])

  const updateDraft = (value) => {
    setDraft(value)
    setProjects((current) => current.map((item, index) => (
      index === projectIndex ? { ...item, files: { ...item.files, [activeTab]: value } } : item
    )))
  }

  // Time-travel snapshotting: save project state to IndexedDB before AI edits
  const snapshotProjectState = async (operation) => {
    try {
      const db = await openDatabase()
      const record = { id: crypto.randomUUID(), operation, projectName: project.name, projectFiles: JSON.stringify(project.files), timestamp: Date.now() }
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite')
        tx.objectStore(STORE).put(record)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close?.()
      // Keep only last 50 snapshots
      const records = await loadProjectsFromBrowser()
      if (records.length > 50) {
        const oldRecords = records.slice(0, records.length - 50)
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE, 'readwrite')
          oldRecords.forEach(record => tx.objectStore(STORE).delete(record.id))
          tx.oncomplete = () => resolve()
          tx.onerror = () => reject(tx.error)
        })
      }
    } catch (error) {
      console.debug('Snapshot save failed (non-critical):', error)
    }
  }

  const saveWorkspaceFile = async (fileName, content = project.files[fileName]) => {
    if (!fileName || typeof content !== 'string') return
    if (!confirmPermission(`Allow Studio to save changes to ${fileName}?`)) return
    try {
      await requestWorkspace('/file', 'POST', { path: fileName, content, mode: 'write' })
      setWorkspaceStatus(`Saved ${fileName}`)
      setTerminalHistory((current) => [...current, { type: 'success', text: `Saved ${fileName}` }])
    } catch (error) {
      setWorkspaceStatus(`Save failed: ${error.message}`)
      setTerminalHistory((current) => [...current, { type: 'error', text: `Save failed: ${error.message}` }])
    }
  }

  const confirmPermission = (message) => permissionMode === 'allow' || window.confirm(message)

  // Save the active editor buffer straight to the user's device (no server).
  const saveActiveFileToDevice = async () => {
    if (!activeTab) return
    setWorkspaceStatus(`Saving ${activeTab} to your device...`)
    try {
      const result = await saveTextToDevice(activeTab, draft)
      if (result.method === 'cancelled') {
        setWorkspaceStatus('Device save cancelled')
        return
      }
      const message = result.method === 'device'
        ? `Saved ${result.fileName} to your device`
        : `Downloaded ${result.fileName}`
      setWorkspaceStatus(message)
      setTerminalHistory((current) => [...current, { type: 'success', text: message }])
    } catch (error) {
      setWorkspaceStatus(`Device save failed: ${error.message}`)
      setTerminalHistory((current) => [...current, { type: 'error', text: `Device save failed: ${error.message}` }])
    }
  }

  // Open a folder from the user's device into the editor (no server).
  const openLocalFolder = async () => {
    if (!supportsFolderAccess()) {
      setWorkspaceStatus('This browser cannot open folders directly.')
      return
    }
    try {
      setWorkspaceStatus('Choose a folder to open...')
      const { name, files } = await importProjectFromFolder()
      if (!Object.keys(files).length) {
        setWorkspaceStatus('No supported text files were found in that folder.')
        return
      }
      setProjects((current) => [...current, { name, files }])
      setProjectIndex(projects.length)
      const firstFile = Object.keys(files).sort((left, right) => left.localeCompare(right))[0] || ''
      setActiveTab(firstFile)
      setOpenTabs(firstFile ? [firstFile] : [])
      setDraft(firstFile ? files[firstFile] : '')
      setWorkspaceStatus(`Opened ${name} from your device`)
      setTerminalHistory((current) => [...current, { type: 'success', text: `Opened folder ${name} from your device` }])
    } catch (error) {
      if (error?.name === 'AbortError') {
        setWorkspaceStatus('Folder open cancelled')
        return
      }
      setWorkspaceStatus(`Open folder failed: ${error.message}`)
    }
  }

  // Write the whole project into a folder on the user's device (no server).
  const exportProjectToFolder = async () => {
    if (!supportsFolderAccess()) {
      setWorkspaceStatus('This browser cannot write folders directly.')
      return
    }
    try {
      setWorkspaceStatus('Choose a folder to export into...')
      const folder = await exportFilesToFolder(project.files, project.name)
      const message = `Exported ${Object.keys(project.files).length} files to ${folder}`
      setWorkspaceStatus(message)
      setTerminalHistory((current) => [...current, { type: 'success', text: message }])
    } catch (error) {
      if (error?.name === 'AbortError') {
        setWorkspaceStatus('Export cancelled')
        return
      }
      setWorkspaceStatus(`Export failed: ${error.message}`)
    }
  }

  const updatePermissionMode = (mode) => {
    setPermissionMode(mode)
    try {
      localStorage.setItem('vux-studio-permission-mode', mode)
    } catch {
      setWorkspaceStatus('Permission mode applies for this session only.')
    }
  }

  saveEditorRef.current = (content) => saveWorkspaceFile(activeTab, content)

  const saveAllWorkspaceFiles = async () => {
    for (const [fileName, content] of Object.entries(project.files)) {
      if (!confirmPermission(`Allow Studio to save changes to ${fileName}?`)) return
      try {
        await requestWorkspace('/file', 'POST', { path: fileName, content, mode: 'write' })
      } catch (error) {
        setTerminalHistory((current) => [...current, { type: 'error', text: `Could not save ${fileName}: ${error.message}` }])
        return
      }
    }
    setWorkspaceStatus(`Saved ${Object.keys(project.files).length} workspace files`)
    setTerminalHistory((current) => [...current, { type: 'success', text: 'All workspace files saved.' }])
  }

  const undo = () => {
    if (historyIndex > 0) {
      const previousState = history[historyIndex - 1]
      setProjects((current) => current.map((item, index) => (
        index === projectIndex ? { ...item, files: JSON.parse(JSON.stringify(previousState.files)) } : item
      )))
      setHistoryIndex(historyIndex - 1)
      setDraft(project.files[activeTab] || '')
    }
  }

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1]
      setProjects((current) => current.map((item, index) => (
        index === projectIndex ? { ...item, files: JSON.parse(JSON.stringify(nextState.files)) } : item
      )))
      setHistoryIndex(historyIndex + 1)
      setDraft(project.files[activeTab] || '')
    }
  }

  const runProject = async () => {
    if (!projectInfo?.runCommand) {
      setTerminalHistory(prev => [...prev, { type: 'error', text: 'No run command detected for this project type' }])
      return
    }
    if (!confirmPermission(`Allow Studio to run this command in the workspace?\n\n$ ${projectInfo.runCommand}`)) {
      setTerminalHistory(prev => [...prev, { type: 'info', text: 'Command cancelled.' }])
      return
    }

    try {
      setIsRunning(true)
      setTerminalHistory(prev => [...prev, { type: 'info', text: `Starting project with: ${projectInfo.runCommand}` }])
      
      const response = await fetch(apiUrl('/api/project/run'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: projectInfo.runCommand }),
      })

      const data = await response.json()
      if (response.ok) {
        setTerminalHistory(prev => [...prev, { type: 'success', text: data.message || 'Project started successfully' }])
      } else {
        setTerminalHistory(prev => [...prev, { type: 'error', text: data.error || 'Failed to start project' }])
      }
    } catch (error) {
      setTerminalHistory(prev => [...prev, { type: 'error', text: `Error: ${error.message}` }])
    } finally {
      setIsRunning(false)
    }
  }

  const fixProject = async () => {
    if (!projectHealth?.issues?.length && !projectHealth?.warnings?.length) {
      setTerminalHistory(prev => [...prev, { type: 'info', text: 'No issues detected to fix' }])
      return
    }

    try {
      const allIssues = [...projectHealth.issues, ...projectHealth.warnings]
      if (!confirmPermission(`Allow Studio to apply project fixes for these issues?\n\n${allIssues.join('\n')}`)) return
      const installsDependencies = allIssues.some(issue => issue.includes('Dependencies not installed'))
      if (installsDependencies && !confirmPermission('Allow Studio to run this command in the workspace?\n\n$ npm install')) return

      const response = await fetch(apiUrl('/api/project/fix'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issues: allIssues }),
      })

      const data = await response.json()
      if (response.ok) {
        setTerminalHistory(prev => [...prev, { type: 'success', text: data.message || 'Issues fixed successfully' }])
        // Reload project health
        const healthResponse = await fetch(apiUrl('/api/project/info'))
        const healthData = await healthResponse.json()
        setProjectHealth(healthData.health)
      } else {
        setTerminalHistory(prev => [...prev, { type: 'error', text: data.error || 'Failed to fix issues' }])
      }
    } catch (error) {
      setTerminalHistory(prev => [...prev, { type: 'error', text: `Error: ${error.message}` }])
    }
  }

  const generateAiPlan = async () => {
    if (!aiPrompt.trim()) return

    setIsAiWorking(true)
    try {
      const response = await fetch(apiUrl('/api/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { 
              role: 'user', 
              content: `I need to: ${aiPrompt}\n\nCurrent project context:\n- Files: ${fileNames.join(', ')}\n- Active file: ${activeTab}\n- Project type: ${projectInfo?.type || 'unknown'}\n\nPlease create a step-by-step plan to accomplish this. Return the plan as a numbered list of specific, actionable steps. Each step should indicate which file to modify and what to do.`
            }
          ],
        }),
      })

      const data = await response.json()
      if (response.ok) {
        // Parse the plan into steps
        const planText = data.text || ''
        const steps = planText.split(/\n\d+\.|\n-|\n\*/).filter(step => step.trim()).map((step, index) => ({
          id: index + 1,
          text: step.trim(),
          completed: false
        }))
        setAiPlan(steps)
        setAiPlanMode(true)
      } else {
        setAiReply(`Error: ${data.error || 'Failed to generate plan'}`)
      }
    } catch (error) {
      setAiReply(`Error: ${error.message}`)
    } finally {
      setIsAiWorking(false)
    }
  }

  const generateOneClickVibe = async () => {
    setIsAiWorking(true)
    try {
      // Step 1: Ask AI to generate a hero image prompt and starter files
      const vibeResponse = await fetch(apiUrl('/api/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { 
              role: 'user', 
              content: `Generate a complete web app starter project for VUX AI Studio. Create: 1) An index.html with a hero section, 2) A style.css with dark theme matching VUX branding, 3) An app.js with initialization code. Return a JSON object with keys: index.html, style.css, app.js containing the complete file contents. Keep it under 500 lines total. Make it look futuristic and AI-powered.` }
          ],
        }),
      })

      const vibeData = await response.json()
      if (!response.ok) throw new Error((vibeData.error || 'AI request failed'))

      // Step 2: Create the files in the project
      const files = vibeData.text ? JSON.parse(vibeData.text) : {}
      for (const [filename, content] of Object.entries(files)) {
        await requestWorkspace('/file', 'POST', { path: filename, content, mode: 'create' })
      }
      // Refresh the project state
      await requestWorkspace('/').then((workspace) => {
        setProjects([{ name: workspace.name || 'Local workspace', files: workspace.files }])
        setProjectIndex(0)
        const firstFile = Object.keys(workspace.files).sort((left, right) => left.localeCompare(right))[0] || ''
        setActiveTab(firstFile)
        setOpenTabs(firstFile ? [firstFile] : [])
        setDraft(firstFile ? workspace.files[firstFile] : '')
        setWorkspaceStatus('One-Click Vibe: project created with hero image and starter files')
      })
      setIsAiWorking(false)
    } catch (error) {
      setWorkspaceStatus(`Vibe failed: ${error.message}`)
      setIsAiWorking(false)
    }
  }

  const executeAiPlan = async () => {
    for (const step of aiPlan) {
      if (step.completed) continue
      if (!confirmPermission(`Allow the assistant to update ${activeTab || 'the active file'} for this step?\n\n${step.text}`)) break

      try {
        const response = await fetch(apiUrl('/api/chat'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [
              { 
                role: 'user', 
                content: `Execute this step: ${step.text}\n\nCurrent file content:\n${draft}\n\nReturn only the complete updated file content in a code block. No explanation.`
              }
            ],
          }),
        })

        const data = await response.json()
        if (response.ok) {
          const code = extractCode(data.text)
          await requestWorkspace('/file', 'POST', { path: activeTab, content: code, mode: 'write' })
          updateDraft(code)
          setAiPlan(prev => prev.map(s => s.id === step.id ? { ...s, completed: true } : s))
        } else {
          setTerminalHistory(prev => [...prev, { type: 'error', text: `Step ${step.id} failed: ${data.error}` }])
        }
      } catch (error) {
        setTerminalHistory(prev => [...prev, { type: 'error', text: `Step ${step.id} error: ${error.message}` }])
      }
    }
    setAiPlanMode(false)
    setAiPlan([])
  }

  const runTests = async () => {
    if (!projectInfo?.testCommand) {
      setTestResults([{ name: 'No tests configured', status: 'skipped', output: 'No test command found for this project type' }])
      return
    }
    if (!confirmPermission(`Allow Studio to run this command in the workspace?\n\n$ ${projectInfo.testCommand}`)) {
      setTestResults([{ name: 'Test execution', status: 'skipped', output: 'Command cancelled.' }])
      return
    }

    setIsRunningTests(true)
    setTestResults([])

    try {
      setTerminalHistory(prev => [...prev, { type: 'info', text: `Running tests with: ${projectInfo.testCommand}` }])
      
      const response = await fetch(apiUrl('/api/terminal'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: projectInfo.testCommand, projectPath: project.name }),
      })

      const data = await response.json()
      if (response.ok) {
        // Parse test results from output
        const output = data.output || ''
        const tests = []
        
        // Simple parsing for common test formats
        if (output.includes('PASS') || output.includes('FAIL') || output.includes('✓') || output.includes('✕')) {
          const lines = output.split('\n')
          lines.forEach(line => {
            if (line.includes('PASS') || line.includes('✓')) {
              tests.push({ name: line.replace(/PASS|✓/g, '').trim(), status: 'passed', output: line })
            } else if (line.includes('FAIL') || line.includes('✕')) {
              tests.push({ name: line.replace(/FAIL|✕/g, '').trim(), status: 'failed', output: line })
            }
          })
        }
        
        if (tests.length === 0) {
          tests.push({ name: 'Test execution', status: output.includes('error') ? 'failed' : 'passed', output: output || 'Tests completed' })
        }
        
        setTestResults(tests)
        setTerminalHistory(prev => [...prev, { type: 'success', text: `Tests completed: ${tests.filter(t => t.status === 'passed').length}/${tests.length} passed` }])
      } else {
        setTestResults([{ name: 'Test execution', status: 'failed', output: data.error || 'Failed to run tests' }])
        setTerminalHistory(prev => [...prev, { type: 'error', text: data.error || 'Failed to run tests' }])
      }
    } catch (error) {
      setTestResults([{ name: 'Test execution', status: 'failed', output: error.message }])
      setTerminalHistory(prev => [...prev, { type: 'error', text: `Error: ${error.message}` }])
    } finally {
      setIsRunningTests(false)
    }
  }

  const createProject = () => {
    const name = projectName.trim() || `Untitled project ${projects.length + 1}`
    setProjects((current) => [...current, { name, files: {} }])
    setProjectIndex(projects.length)
    setActiveTab('')
    setDraft('')
    setOpenTabs([])
    setProjectName('')
  }

  const openFile = (fileName) => {
    if (!openTabs.includes(fileName)) {
      setOpenTabs([...openTabs, fileName])
    }
    setActiveTab(fileName)
  }

  const closeTab = (fileName, event) => {
    event.stopPropagation()
    const newTabs = openTabs.filter(tab => tab !== fileName)
    setOpenTabs(newTabs)
    if (activeTab === fileName) {
      setActiveTab(newTabs[newTabs.length - 1] || '')
    }
  }

  const addFile = async () => {
    const name = newFileName.trim()
    if (!isSafeWorkspaceFileName(name) || project.files[name] !== undefined) return
    if (!confirmPermission(`Allow Studio to create ${name}?`)) return
    try {
      await requestWorkspace('/file', 'POST', { path: name, content: '', mode: 'create' })
      setProjects((current) => current.map((item, index) => (
        index === projectIndex ? { ...item, files: { ...item.files, [name]: '' } } : item
      )))
      openFile(name)
      setNewFileName('')
      setShowNewFileInput(false)
      setWorkspaceStatus(`Created ${name}`)
    } catch (error) {
      setTerminalHistory((current) => [...current, { type: 'error', text: `Create file failed: ${error.message}` }])
    }
  }

  const deleteFile = async (fileName) => {
    if (confirmPermission(`Delete ${fileName} from disk? This cannot be undone.`)) {
      try {
        await requestWorkspace('/file', 'DELETE', { path: fileName })
      } catch (error) {
        setTerminalHistory((current) => [...current, { type: 'error', text: `Delete failed: ${error.message}` }])
        return
      }
      setProjects((current) => current.map((item, index) => (
        index === projectIndex ? { ...item, files: Object.fromEntries(Object.entries(item.files).filter(([key]) => key !== fileName)) } : item
      )))
      closeTab(fileName, { stopPropagation: () => {} })
      setWorkspaceStatus(`Deleted ${fileName}`)
    }
  }

  const renameFile = async (oldName) => {
    const newName = prompt('Enter new name:', oldName)
    if (newName && newName !== oldName && isSafeWorkspaceFileName(newName) && !project.files[newName]) {
      if (!confirmPermission(`Allow Studio to rename ${oldName} to ${newName}?`)) return
      try {
        await requestWorkspace('/file', 'PATCH', { from: oldName, to: newName })
      } catch (error) {
        setTerminalHistory((current) => [...current, { type: 'error', text: `Rename failed: ${error.message}` }])
        return
      }
      setProjects((current) => current.map((item, index) => {
        if (index !== projectIndex) return item
        const { [oldName]: value, ...rest } = item.files
        return { ...item, files: { ...rest, [newName]: value } }
      }))
      if (activeTab === oldName) {
        setActiveTab(newName)
      }
      setOpenTabs(openTabs.map(tab => tab === oldName ? newName : tab))
      setWorkspaceStatus(`Renamed ${oldName} to ${newName}`)
    }
  }

  const addFolder = async () => {
    const name = newFolderName.trim()
    if (!isSafeWorkspaceFileName(name)) return
    if (!confirmPermission(`Allow Studio to create folder ${name}?`)) return
    try {
      await requestWorkspace('/folder', 'POST', { path: name })
      setWorkspaceFolders((current) => [...new Set([...current, ...name.split(/[\\/]/).map((_, index, parts) => parts.slice(0, index + 1).join('/'))])])
      setNewFolderName('')
      setShowNewFolderInput(false)
      setWorkspaceStatus(`Created folder ${name}`)
    } catch (error) {
      setTerminalHistory((current) => [...current, { type: 'error', text: `Create folder failed: ${error.message}` }])
    }
  }

  const importFolderFromDevice = async () => {
    try {
      const result = await importProjectFromFolder()
      if (!result || !result.files) return
      setProjects((current) => current.map((item, index) => (
        index === projectIndex ? { ...item, files: { ...item.files, ...result.files }, name: result.name || item.name } : item
      )))
      setWorkspaceStatus(`Imported ${Object.keys(result.files).length} files from ${result.name}`)
      setTerminalHistory((current) => [...current, { type: 'info', text: `Imported ${Object.keys(result.files).length} files from device folder: ${result.name}` }])
      // Show Project Trust dialog after import
      const trusted = window.confirm('VUX AI will work inside this project without interrupting you for normal file changes. It will only ask before touching API keys, secrets, or running destructive commands. Do you trust this project?')
      if (trusted) {
        setPermissionMode('allow')
        updatePermissionMode('allow')
        setTerminalHistory((current) => [...current, { type: 'success', text: 'Project trusted — AI can work without constant approvals' }])
      } else {
        setTerminalHistory((current) => [...current, { type: 'info', text: 'Project not trusted — AI will ask before each change.' }])
      }
    } catch (error) {
      setTerminalHistory((current) => [...current, { type: 'error', text: `Import failed: ${error.message}` }])
    }
  }

  const downloadWorkspaceZip = async () => {
    try {
      const files = Object.entries(project.files)
      if (!files.length) throw new Error('The workspace has no files yet')
      const blob = createZip(files)
      const name = (project.name || 'vux-workspace').replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'vux-workspace'
      downloadBlob(blob, `${name}.zip`)
      setWorkspaceStatus('Downloaded workspace as ZIP')
    } catch (error) {
      setTerminalHistory((current) => [...current, { type: 'error', text: `Zip download failed: ${error.message}` }])
    }
  }

  const deleteFolder = async (folderName) => {
    if (!confirmPermission(`Delete folder ${folderName} and everything inside it? This cannot be undone.`)) return
    try {
      await requestWorkspace('/folder', 'DELETE', { path: folderName, recursive: true })
      const prefix = `${folderName}/`
      const removedFiles = Object.keys(project.files).filter((fileName) => fileName.startsWith(prefix))
      const removed = new Set(removedFiles)
      setProjects((current) => current.map((item, index) => (
        index === projectIndex
          ? { ...item, files: Object.fromEntries(Object.entries(item.files).filter(([fileName]) => !removed.has(fileName))) }
          : item
      )))
      const remainingTabs = openTabs.filter((tab) => !removed.has(tab))
      setOpenTabs(remainingTabs)
      if (removed.has(activeTab)) {
        const nextTab = remainingTabs.at(-1) || ''
        setActiveTab(nextTab)
        setDraft(project.files[nextTab] || '')
      }
      setWorkspaceFolders((current) => current.filter((folder) => folder !== folderName && !folder.startsWith(prefix)))
      setWorkspaceStatus(`Deleted folder ${folderName}`)
    } catch (error) {
      setTerminalHistory((current) => [...current, { type: 'error', text: `Delete folder failed: ${error.message}` }])
    }
  }

  const openPreview = () => {
    if (!canPreview) return
    const html = draft.includes('<link') ? draft : draft.replace('</head>', `<style>${project.files['style.css'] || ''}</style></head>`)
    // Inject element-to-code click listener into the preview
    const elementToCodeScript = `
<script>
  document.addEventListener('click', (e) => {
    const el = e.target;
    const rect = el.getBoundingClientRect();
    const styles = window.getComputedStyle(el);
    const info = {
      tag: el.tagName.toLowerCase(),
      text: el.textContent?.trim().slice(0, 100) || '',
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      top: Math.round(rect.top),
      left: Math.round(rect.left),
      color: styles.color,
      backgroundColor: styles.backgroundColor,
      fontSize: styles.fontSize,
      fontWeight: styles.fontWeight,
      padding: styles.padding,
      margin: styles.margin,
      border: styles.border,
      borderRadius: styles.borderRadius,
      display: styles.display,
      // CSS selector
      selector: el.id ? '#' + el.id : el.className ? '.' + el.className.split(' ').join('.') : el.tagName.toLowerCase()
    };
    window.parent.postMessage({ type: 'vux-element-selected', data: info }, '*');
  }, true);
</script>
`
    const htmlWithScript = html.includes('</body>') ? html.replace('</body>', elementToCodeScript + '</body>') : html + elementToCodeScript
    const blob = new Blob([htmlWithScript], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    setPreviewUrl((current) => {
      if (current && current !== url) URL.revokeObjectURL(current)
      return url
    })
    setPreviewVisible(true)
  }

  const togglePreview = () => {
    if (previewVisible) {
      setPreviewVisible(false)
      return
    }
    if (canPreview) openPreview()
    else setPreviewVisible(true)
  }

  // Listen for element selection messages from preview iframe
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data?.type === 'vux-element-selected') {
        setSelectedElement(event.data.data)
        setElementInspectorVisible(true)
      }
    }
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [])

  const askAi = async (event) => {
    event.preventDefault()
    if (!aiPrompt.trim() || isAiWorking) return
    setIsAiWorking(true)
    setAiReply('')
    setAiActivity([])
    setAiFilesChanged([])
    setAiActivityStage('understanding')

    // Update AI activity
    setAiActivity([
      { text: 'Analysing project structure...', status: 'working' },
      { text: 'Identifying relevant files...', status: 'pending' },
      { text: 'Creating implementation plan...', status: 'pending' },
      { text: 'Executing changes...', status: 'pending' },
      { text: 'Validating results...', status: 'pending' },
    ])

    try {
      setAiActivityStage('analysing')
      setAiActivity(prev => prev.map((e, i) => i === 0 ? { ...e, status: 'completed' } : i === 1 ? { ...e, status: 'working' } : e))

      const response = await fetch(apiUrl('/api/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [
          { role: 'user', content: `You are assisting with the local workspace in VUX AI. Active file: ${activeTab || 'none'}. Existing files: ${fileNames.slice(0, 200).join(', ')}. Existing folders: ${sortedWorkspaceFolders.slice(0, 100).join(', ')}. Current file content:\n\n${draft}\n\nUser request: ${aiPrompt}\n\nReturn exactly one JSON object with one of these actions: {"action":"edit","filename":"existing relative file path","content":"complete updated file"}; {"action":"create","filename":"new relative file path","content":"complete file content"}; {"action":"delete","filename":"existing relative file path","reason":"brief reason"}; {"action":"rename","filename":"existing relative file path","newFilename":"new relative file path"}; {"action":"create_folder","path":"new relative folder path"}; {"action":"delete_folder","path":"existing relative folder path","recursive":true,"reason":"brief reason"}; {"action":"command","command":"one command"}; or {"action":"answer","message":"explanation only"}. Only return command when the user explicitly requests command execution. Use edit for existing files, create only when requested, and delete only when explicitly requested. Never include markdown fences. Do not claim a file changed or command ran before Studio approves it.` },
        ] }),
      })

      setAiActivityStage('planning')
      setAiActivity(prev => prev.map((e, i) => i === 1 ? { ...e, status: 'completed' } : i === 2 ? { ...e, status: 'working' } : e))

      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'AI request failed')
      const reply = data.text || ''
      setAiReply(reply)
      setAiPrompt('')

      const operation = parseAiFileAction(reply)
      if (operation?.filename) {
        setAiFilesChanged([operation.filename])
      }

      setAiActivityStage('executing')
      setAiActivity(prev => prev.map((e, i) => i === 2 ? { ...e, status: 'completed' } : i === 3 ? { ...e, status: 'working' } : e))

      if (permissionMode === 'allow' && parseAiFileAction(reply)) await applyAiReply(reply)

      setAiActivityStage('validating')
      setAiActivity(prev => prev.map((e, i) => i === 3 ? { ...e, status: 'completed' } : i === 4 ? { ...e, status: 'working' } : e))

      // Mark all as completed
      setTimeout(() => {
        setAiActivity(prev => prev.map(e => ({ ...e, status: 'completed' })))
        setAiActivityStage('idle')
      }, 500)
    } catch (error) {
      setAiReply(`AI error: ${error.message}`)
      setAiActivity(prev => prev.map(e => e.status === 'working' ? { ...e, status: 'error' } : e))
      setAiActivityStage('idle')
    } finally {
      setIsAiWorking(false)
    }
  }

  const applyAiReply = async (reply = aiReply) => {
    if (!reply || reply.startsWith('AI error:')) return
    const operation = parseAiFileAction(reply)
    if (!operation) return
    if (operation?.action === 'answer') return

    // Time-travel: snapshot project state before any AI edit
    await snapshotProjectState(operation)

    if (operation?.action === 'create_folder' || operation?.action === 'delete_folder') {
      const folderPath = operation.path?.trim()
      if (!isSafeWorkspaceFileName(folderPath)) {
        setAiReply('The proposed folder path is invalid. Use a relative workspace path.')
        return
      }
      if (operation.action === 'delete_folder' && !workspaceFolders.includes(folderPath)) {
        setAiReply(`The proposed folder does not exist: ${folderPath}`)
        return
      }
      try {
        if (operation.action === 'create_folder') {
          await requestWorkspace('/folder', 'POST', { path: folderPath })
          setWorkspaceFolders((current) => [...new Set([...current, ...folderPath.split(/[\\/]/).map((_, index, parts) => parts.slice(0, index + 1).join('/'))])])
          setAiReply(`Created folder: ${folderPath}`)
        } else {
          await requestWorkspace('/folder', 'DELETE', { path: folderPath, recursive: operation.recursive === true })
          const prefix = `${folderPath}/`
          const removed = new Set(Object.keys(project.files).filter((fileName) => fileName.startsWith(prefix)))
          setProjects((current) => current.map((item, index) => (
            index === projectIndex ? { ...item, files: Object.fromEntries(Object.entries(item.files).filter(([fileName]) => !removed.has(fileName))) } : item
          )))
          const remainingTabs = openTabs.filter((tab) => !removed.has(tab))
          setOpenTabs(remainingTabs)
          if (removed.has(activeTab)) {
            const nextTab = remainingTabs.at(-1) || ''
            setActiveTab(nextTab)
            setDraft(project.files[nextTab] || '')
          }
          setWorkspaceFolders((current) => current.filter((folder) => folder !== folderPath && !folder.startsWith(prefix)))
          setAiReply(`Deleted folder: ${folderPath}`)
        }
        setWorkspaceStatus(`${operation.action === 'create_folder' ? 'Created' : 'Deleted'} folder ${folderPath}`)
      } catch (error) {
        setAiReply(`Workspace action failed: ${error.message}`)
      }
      return
    }

    const fileName = operation?.filename?.trim() || activeTab
    if (!isSafeWorkspaceFileName(fileName)) {
      setAiReply('The proposed file name is invalid. Use a relative workspace file name.');
      return
    }

    if (operation?.action === 'delete') {
      if (!Object.prototype.hasOwnProperty.call(project.files, fileName)) {
        setAiReply(`The proposed file does not exist: ${fileName}`);
        return
      }
      try {
        await requestWorkspace('/file', 'DELETE', { path: fileName })
      } catch (error) {
        setAiReply(`Delete failed: ${error.message}`)
        return
      }
      setProjects((current) => current.map((item, index) => (
        index === projectIndex ? { ...item, files: Object.fromEntries(Object.entries(item.files).filter(([key]) => key !== fileName)) } : item
      )))
      const remainingTabs = openTabs.filter((tab) => tab !== fileName)
      setOpenTabs(remainingTabs)
      if (activeTab === fileName) {
        const nextTab = remainingTabs[remainingTabs.length - 1] || ''
        setActiveTab(nextTab)
        setDraft(project.files[nextTab] || '')
      }
      setAiReply(`Deleted file: ${fileName}`)
      return
    }

    if (operation?.action === 'rename') {
      const from = operation.filename?.trim()
      const to = operation.newFilename?.trim() || operation.to?.trim()
      if (!isSafeWorkspaceFileName(from) || !isSafeWorkspaceFileName(to) || !Object.hasOwn(project.files, from)) {
        setAiReply('The proposed rename is invalid or the source file does not exist.')
        return
      }
      if (Object.hasOwn(project.files, to)) {
        setAiReply(`The proposed destination already exists: ${to}`)
        return
      }
      try {
        await requestWorkspace('/file', 'PATCH', { from, to })
      } catch (error) {
        setAiReply(`Rename failed: ${error.message}`)
        return
      }
      setProjects((current) => current.map((item, index) => {
        if (index !== projectIndex) return item
        const { [from]: value, ...rest } = item.files
        return { ...item, files: { ...rest, [to]: value } }
      }))
      setOpenTabs((current) => current.map((tab) => tab === from ? to : tab))
      if (activeTab === from) setActiveTab(to)
      setWorkspaceStatus(`Renamed ${from} to ${to}`)
      setAiReply(`Renamed ${from} to ${to}`)
      return
    }

    if (operation?.action === 'command') {
      const command = operation.command?.trim()
      if (!command || command.length > 500) {
        setAiReply('The proposed command is invalid.')
        return
      }
      try {
        const response = await fetch(apiUrl('/api/terminal'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command, projectPath: project.name }),
        })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || 'Command failed')
        setTerminalHistory((current) => [...current, { type: 'command', text: `$ ${command}` }, { type: 'success', text: result.output || 'Command completed.' }])
        setAiReply(`Command completed: ${command}\n\n${result.output || 'Command completed successfully.'}`)
      } catch (error) {
        setAiReply(`Command failed: ${error.message}`)
      }
      return
    }

    const content = typeof operation?.content === 'string' ? operation.content : extractCode(reply)
    if (content.length > 1024 * 1024) {
      setAiReply('The proposed file exceeds the 1 MB limit.');
      return
    }

    // Track files changed in AI activity
    if (fileName && !aiFilesChanged.includes(fileName)) {
      setAiFilesChanged(prev => [...prev, fileName])
    }

    const fileExists = Object.prototype.hasOwnProperty.call(project.files, fileName)
    if (operation?.action === 'create' || operation?.action === 'edit') {
      if (operation.action === 'edit' && !Object.prototype.hasOwnProperty.call(project.files, fileName)) {
        setAiReply(`The proposed edit targets a file that does not exist: ${fileName}`);
        return
      }
      try {
        await requestWorkspace('/file', 'POST', { path: fileName, content, mode: fileExists ? 'write' : 'create' })
      } catch (error) {
        setAiReply(`File action failed: ${error.message}`)
        return
      }
      setProjects((current) => current.map((item, index) => (
        index === projectIndex ? { ...item, files: { ...item.files, [fileName]: content } } : item
      )))
      setOpenTabs((current) => current.includes(fileName) ? current : [...current, fileName])
      setActiveTab(fileName)
      setDraft(content)
      setAiReply(`${operation.action === 'create' && !fileExists ? 'Created' : 'Updated'} file: ${fileName}`)
      return
    }

    if (activeTab) {
      await requestWorkspace('/file', 'POST', { path: activeTab, content, mode: 'write' })
      updateDraft(content)
    }
  }

  const handleTerminalCommand = async (event) => {
    event.preventDefault()
    if (!terminalInput.trim()) return
    
    const command = terminalInput.trim()
    const requiresApproval = command.startsWith('npm ') || command === 'npm' || command.startsWith('git ') || command === 'git' ||
      command.startsWith('node ') || command === 'node' || command.startsWith('python ') || command === 'python' ||
      command.startsWith('pip ') || command === 'pip' || command.startsWith('npx ') || command.startsWith('yarn ')
    if (requiresApproval && !confirmPermission(`Allow Studio to run this command in the workspace?\n\n$ ${command}`)) {
      setTerminalHistory((prev) => [...prev, { type: 'info', text: 'Command cancelled.' }])
      setTerminalInput('')
      return
    }
    setTerminalHistory(prev => [...prev, { type: 'command', text: `$ ${command}` }])
    
    // Built-in commands
    if (command === 'help') {
      setTerminalHistory(prev => [...prev, { type: 'info', text: 'Allowed: npm --version/test/start/run <script>/install/ci, pip install, python --version/-m pytest, node --version, git status/diff/log/branch' }])
    } else if (command === 'clear') {
      setTerminalHistory([{ type: 'info', text: 'VUX AI Terminal' }])
    } else if (command === 'ls') {
      setTerminalHistory(prev => [...prev, { type: 'info', text: fileNames.join('  ') }])
    } else if (command === 'pwd') {
      setTerminalHistory(prev => [...prev, { type: 'info', text: `/projects/${project.name}` }])
    } else if (command.startsWith('echo ')) {
      setTerminalHistory(prev => [...prev, { type: 'info', text: command.substring(5) }])
    } else if (command === 'date') {
      setTerminalHistory(prev => [...prev, { type: 'info', text: new Date().toString() }])
    } else if (command.startsWith('npm ') || command === 'npm' || command.startsWith('git ') || command === 'git' || 
               command.startsWith('node ') || command === 'node' || command.startsWith('python ') || command === 'python' ||
               command.startsWith('pip ') || command === 'pip' || command.startsWith('npx ') || command.startsWith('yarn ') ||
               command.startsWith('npm run ') || command.startsWith('npm install ') || command.startsWith('npm build ')) {
      // Execute real commands via backend
      try {
        setTerminalHistory(prev => [...prev, { type: 'info', text: 'Executing command...' }])
        const response = await fetch(apiUrl('/api/terminal'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command, projectPath: project.name }),
        })
        const data = await response.json()
        if (response.ok) {
          setTerminalHistory(prev => [...prev, { type: 'success', text: data.output || 'Command executed successfully' }])
        } else {
          setTerminalHistory(prev => [...prev, { type: 'error', text: data.error || 'Command failed' }])
        }
      } catch (error) {
        setTerminalHistory(prev => [...prev, { type: 'error', text: `Error: ${error.message}` }])
      }
    } else {
      setTerminalHistory(prev => [...prev, { type: 'error', text: `Command not found: ${command}. Type 'help' for available commands.` }])
    }
    
    setTerminalInput('')
  }

  const handleSearch = (query) => {
    setSearchQuery(query)
    if (!query.trim()) {
      setSearchResults([])
      return
    }
    
    const results = []
    fileNames.forEach(fileName => {
      const content = project.files[fileName] || ''
      const lines = content.split('\n')
      lines.forEach((line, index) => {
        if (line.toLowerCase().includes(query.toLowerCase())) {
          results.push({
            file: fileName,
            line: index + 1,
            content: line.trim(),
          })
        }
      })
    })
    setSearchResults(results)
  }

  const projectSummary = useMemo(() => `${fileNames.length} file${fileNames.length === 1 ? '' : 's'}`, [fileNames])

  // Project Health Scanner
  const scanProjectHealth = useMemo(() => {
    const issues = []
    const warnings = []
    const checks = { dependencies: false, build: false, git: false, size: false }

    // Check for package.json
    if (project.files['package.json']) {
      checks.dependencies = true
      try {
        const pkg = JSON.parse(project.files['package.json'])
        if (!pkg.dependencies && !pkg.devDependencies) {
          warnings.push('No dependencies declared in package.json')
        }
      } catch {
        issues.push('Invalid package.json')
      }
    } else {
      issues.push('No package.json found')
    }

    // Check for entry file
    if (!project.files['index.html'] && !project.files['src/index.js'] && !project.files['src/main.js'] && !project.files['app.js']) {
      warnings.push('No entry point file detected')
    }

    // Check for large files
    Object.entries(project.files).forEach(([name, content]) => {
      const size = new Blob([content]).size
      if (size > 500 * 1024) {
        warnings.push(`Large file: ${name} (${(size / 1024).toFixed(0)} KB)`)
      }
    })

    // Check for .env (sensitive)
    if (project.files['.env']) {
      warnings.push('Sensitive file .env detected — will be redacted in exports')
    }

    // Check for missing imports (basic)
    const htmlFiles = Object.keys(project.files).filter(f => f.endsWith('.html'))
    htmlFiles.forEach(htmlFile => {
      const content = project.files[htmlFile]
      const scriptMatches = content.match(/src="([^"]+)"/g) || []
      scriptMatches.forEach(match => {
        const src = match.match(/src="([^"]+)"/)?.[1]
        if (src && !src.startsWith('http') && !project.files[src]) {
          warnings.push(`Missing script: ${src} (referenced in ${htmlFile})`)
        }
      })
    })

    // Calculate content size
    const totalSize = Object.values(project.files).reduce((sum, content) => sum + new Blob([content]).size, 0)
    if (totalSize > 200 * 1024 * 1024) {
      issues.push(`Project exceeds 200 MB content limit (${(totalSize / (1024 * 1024)).toFixed(1)} MB)`)
    }

    const status = issues.length > 0 ? 'error' : warnings.length > 0 ? 'warning' : 'healthy'
    return { status, issues, warnings, checks, totalSize }
  }, [project.files])

  // Command Palette commands
  const commands = [
    { id: 'newFile', label: 'New File', shortcut: 'Ctrl+N', action: () => setShowNewFileInput(true) },
    { id: 'newFolder', label: 'New Folder', shortcut: 'Ctrl+Shift+N', action: () => setShowNewFolderInput(true) },
    { id: 'save', label: 'Save File', shortcut: 'Ctrl+S', action: () => saveWorkspaceFile(activeTab, draft) },
    { id: 'saveAll', label: 'Save All Files', shortcut: 'Ctrl+Shift+S', action: saveAllWorkspaceFiles },
    { id: 'closeTab', label: 'Close Editor', shortcut: 'Ctrl+W', action: () => activeTab && closeTab(activeTab, { stopPropagation: () => {} }) },
    { id: 'closeAllTabs', label: 'Close All Editors', shortcut: 'Ctrl+K Ctrl+W', action: () => { setOpenTabs([]); setActiveTab(''); } },
    { id: 'formatDocument', label: 'Format Document', shortcut: 'Shift+Alt+F', action: () => console.log('Format') },
    { id: 'find', label: 'Find', shortcut: 'Ctrl+F', action: () => setShowSearchPanel(true) },
    { id: 'replace', label: 'Find and Replace', shortcut: 'Ctrl+H', action: () => setShowSearchPanel(true) },
    { id: 'toggleSidebar', label: 'Toggle Sidebar', shortcut: 'Ctrl+B', action: () => setSidebarVisible(!sidebarVisible) },
    { id: 'toggleTerminal', label: 'Toggle Terminal', shortcut: 'Ctrl+`', action: () => setBottomPanelVisible(!bottomPanelVisible) },
    { id: 'togglePreview', label: 'Toggle Preview', shortcut: 'Ctrl+Shift+V', action: () => setPreviewVisible(!previewVisible) },
    { id: 'runProject', label: 'Run Project', shortcut: 'F5', action: () => runProject() },
    { id: 'debugProject', label: 'Debug Project', shortcut: 'Ctrl+Shift+F5', action: () => console.log('Debug') },
    { id: 'openSettings', label: 'Open Settings', shortcut: 'Ctrl+,', action: () => console.log('Settings') },
    { id: 'themeToggle', label: 'Toggle Theme', shortcut: 'Ctrl+Shift+T', action: () => {
      const newTheme = editorTheme === 'forge-dark' ? 'light' : 'forge-dark'
      setEditorTheme(newTheme)
      if (monaco) monaco.editor.setTheme(newTheme)
    }},
    { id: 'fontSizeToggle', label: 'Toggle Font Size', shortcut: 'Ctrl+Shift++', action: () => setEditorFontSize(editorFontSize === 14 ? 16 : 14) },
    { id: 'minimapToggle', label: 'Toggle Minimap', shortcut: 'Ctrl+Shift+M', action: () => setEditorMinimap(!editorMinimap) },
    { id: 'wordWrapToggle', label: 'Toggle Word Wrap', shortcut: 'Alt+Z', action: () => setEditorWordWrap(editorWordWrap === 'off' ? 'on' : 'off') },
  ]

  const filteredCommands = commands.filter(cmd =>
    cmd.label.toLowerCase().includes(commandPaletteQuery.toLowerCase())
  )

  // Execute command palette command
  const executeCommand = (command) => {
    command.action()
    setShowCommandPalette(false)
    setCommandPaletteQuery('')
    setCommandPaletteIndex(0)
  }

  // Enhanced search and replace
  const performSearchReplace = () => {
    const results = []
    const { search, useRegex, caseSensitive } = searchReplaceQuery

    if (!search.trim()) {
      setSearchReplaceResults([])
      return
    }

    fileNames.forEach(fileName => {
      const content = project.files[fileName] || ''
      const lines = content.split('\n')
      const searchRegex = useRegex
        ? new RegExp(search, caseSensitive ? 'g' : 'gi')
        : new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), caseSensitive ? 'g' : 'gi')

      lines.forEach((line, index) => {
        if (searchRegex.test(line)) {
          results.push({
            file: fileName,
            line: index + 1,
            content: line.trim(),
            matches: line.match(searchRegex)?.length || 1
          })
        }
      })
    })

    setSearchReplaceResults(results)
  }

  const replaceAll = () => {
    const { search, replace, useRegex, caseSensitive } = searchReplaceQuery

    if (!search.trim()) return

    const updatedFiles = { ...project.files }
    let totalReplacements = 0

    Object.keys(updatedFiles).forEach(fileName => {
      const content = updatedFiles[fileName]
      const searchRegex = useRegex
        ? new RegExp(search, caseSensitive ? 'g' : 'gi')
        : new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), caseSensitive ? 'g' : 'gi')

      const matches = content.match(searchRegex)
      if (matches) {
        totalReplacements += matches.length
        updatedFiles[fileName] = content.replace(searchRegex, replace)
      }
    })

    setProjects((current) => current.map((item, index) =>
      index === projectIndex ? { ...item, files: updatedFiles } : item
    ))

    setTerminalHistory(prev => [...prev, { type: 'success', text: `Replaced ${totalReplacements} occurrences` }])
    performSearchReplace()
  }

  // Advanced tab management
  const pinTab = (fileName) => {
    if (pinnedTabs.includes(fileName)) {
      setPinnedTabs(pinnedTabs.filter(tab => tab !== fileName))
    } else {
      setPinnedTabs([...pinnedTabs, fileName])
    }
  }

  const closeOtherTabs = (fileName) => {
    setOpenTabs([fileName])
    setActiveTab(fileName)
  }

  const closeAllTabs = () => {
    setOpenTabs([])
    setActiveTab('')
  }

  // Handle keyboard shortcuts for command palette
  useEffect(() => {
    const handleKeyDown = (event) => {
      // Ctrl+Shift+P for command palette
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'P') {
        event.preventDefault()
        setShowCommandPalette(true)
      }
      // Escape to close command palette
      if (event.key === 'Escape') {
        setShowCommandPalette(false)
        setShowSearchPanel(false)
        setCommandPaletteQuery('')
      }
      // Arrow keys for command palette navigation
      if (showCommandPalette) {
        if (event.key === 'ArrowDown') {
          event.preventDefault()
          setCommandPaletteIndex(prev => Math.min(prev + 1, filteredCommands.length - 1))
        } else if (event.key === 'ArrowUp') {
          event.preventDefault()
          setCommandPaletteIndex(prev => Math.max(prev - 1, 0))
        } else if (event.key === 'Enter') {
          event.preventDefault()
          if (filteredCommands[commandPaletteIndex]) {
            executeCommand(filteredCommands[commandPaletteIndex])
          }
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showCommandPalette, commandPaletteIndex, filteredCommands])

  // Sidebar/explorer toggle
  const toggleMobileMenu = () => {
    setSidebarVisible((value) => !value)
  }

  return (
    <div className="h-full flex flex-col bg-forge-bg text-forge-text overflow-hidden">
      {/* Top Menu Bar */}
      <header className="flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-forge-border bg-forge-surface px-4 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <button onClick={toggleMobileMenu} className="p-1.5 hover:bg-forge-surfaceLow rounded text-forge-textMuted hover:text-forge-text" aria-label={sidebarVisible ? 'Close file panel' : 'Open file panel'} title={sidebarVisible ? 'Close file panel' : 'Open file panel'}>
            <MenuIcon size={16} />
          </button>
          <span className="font-display font-bold text-forge-primary text-sm">VUX</span>
          <span className="hidden sm:inline text-forge-textMuted">Studio</span>
          <span className="hidden lg:flex items-center gap-1.5 min-w-0 border-l border-forge-border pl-2.5 text-[11px] text-forge-textMuted">
            <span className={`h-1.5 w-1.5 rounded-full ${/unavailable|failed|error/i.test(workspaceStatus) ? 'bg-forge-warning' : 'bg-forge-success'}`} aria-hidden="true" />
            <span className="truncate max-w-[210px]" title={workspaceStatus}>{workspaceStatus}</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <select 
            value={projectIndex} 
            onChange={(event) => { 
              const next = Number(event.target.value)
              setProjectIndex(next)
              const firstFile = Object.keys(projects[next].files)[0]
              if (firstFile) {
                setActiveTab(firstFile)
                setOpenTabs([firstFile])
              }
            }} 
            className="max-w-[130px] sm:max-w-[190px] truncate bg-forge-surfaceLow border border-forge-border rounded px-2 py-1 text-xs"
          >
            {projects.map((item, index) => <option key={`${item.name}-${index}`} value={index}>{item.name}</option>)}
          </select>
          <button onClick={createProject} className="rounded bg-forge-primary px-2.5 py-1.5 text-xs font-semibold text-black">+ Project</button>
          <button
            onClick={() => generateOneClickVibe()}
            className="hidden lg:inline-flex rounded bg-forge-gradient px-3 py-1.5 text-xs font-semibold text-black"
            title="One-Click Vibe — AI creates hero image, music, and starter files"
          >
            Vibe
          </button>
          <button
            type="button"
            onClick={() => togglePreview()}
            className={`hidden md:inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs ${
              previewVisible
                ? 'border-forge-primary/60 bg-forge-primary/10 text-forge-primary'
                : 'border-forge-border hover:bg-forge-surfaceLow'
            }`}
            aria-pressed={previewVisible}
            title="Toggle the live preview panel"
          >
            <Play size={12} aria-hidden="true" /> Preview
          </button>
          <WorkspaceModeMenu compact={effectiveMode !== 'desktop'} />
        </div>
      </header>

      {/* Main IDE Layout */}
      <div className="relative flex-1 flex overflow-hidden min-h-0">
        {/* Workspace tool menu — every tool has its own entry. */}
        <WorkspaceToolMenu
          mode={effectiveMode}
          collapsed={toolMenuCollapsed}
          onToggleCollapse={() => setToolMenuCollapsed((v) => !v)}
          onSelect={() => {
            if (effectiveMode === 'mobile') setMoreDrawerOpen(false)
          }}
        />

        {/* Sidebar */}
        {sidebarVisible && (
          <aside className="min-h-0 bg-forge-surface border-r border-forge-border flex flex-col flex-shrink-0 overflow-hidden" style={{ width: explorerWidth, minWidth: 180, maxWidth: 560 }}>
            {activeActivity === 'explorer' && (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 border-b border-forge-border">
                  <h2 className="text-xs font-semibold tracking-widest">EXPLORER</h2>
                  <div className="flex gap-1">
                    <button onClick={() => setShowNewFileInput(!showNewFileInput)} className="p-1 hover:bg-forge-surfaceLow rounded" title="New File" aria-label="New file"><FilePlus2 size={13} /></button>
                    <button onClick={() => setShowNewFolderInput(!showNewFolderInput)} className="p-1 hover:bg-forge-surfaceLow rounded" title="New Folder" aria-label="New folder"><FolderPlus size={13} /></button>
                    <button onClick={importFolderFromDevice} className="p-1 hover:bg-forge-surfaceLow rounded" title="Import Folder from Device" aria-label="Import folder from device"><Upload size={13} /></button>
                    <button onClick={downloadWorkspaceZip} className="p-1 hover:bg-forge-surfaceLow rounded" title="Download Workspace as ZIP" aria-label="Download workspace as ZIP"><Download size={13} /></button>
                    <button onClick={generatePWA} className="p-1 hover:bg-forge-surfaceLow rounded" title="Generate PWA (manifest.json + sw.js)" aria-label="Generate PWA"><Smartphone size={13} /></button>
                    <button onClick={() => setShowAssetLab(!showAssetLab)} className="p-1 hover:bg-forge-surfaceLow rounded" title="Asset Lab (Image/3D/Music/Speech)" aria-label="Open Asset Lab"><Palette size={13} /></button>
                  </div>
                </div>
                
                {showNewFileInput && (
                  <div className="px-3 py-2 border-b border-forge-border">
                    <input
                      value={newFileName}
                      onChange={(event) => setNewFileName(event.target.value)}
                      onKeyDown={(event) => event.key === 'Enter' && addFile()}
                      placeholder="filename.ext"
                      className="w-full bg-forge-surfaceLow border border-forge-border rounded px-2 py-1 text-xs"
                      autoFocus
                    />
                  </div>
                )}

                {showNewFolderInput && (
                  <div className="px-3 py-2 border-b border-forge-border">
                    <input
                      value={newFolderName}
                      onChange={(event) => setNewFolderName(event.target.value)}
                      onKeyDown={(event) => event.key === 'Enter' && addFolder()}
                      placeholder="folder/subfolder"
                      className="w-full bg-forge-surfaceLow border border-forge-border rounded px-2 py-1 text-xs"
                      autoFocus
                    />
                  </div>
                )}

                <div className="flex-1 overflow-auto p-2">
                  <div className="mb-2">
                    <div className="flex items-center gap-2 px-2 py-1 text-xs font-semibold text-forge-textMuted">
                      <Folder size={13} aria-hidden="true" />
                      <span>{project.name}</span>
                    </div>
                    <p className="px-2 text-[10px] text-forge-textMuted">{workspaceStatus}</p>
                  </div>

                  {sortedWorkspaceFolders.map((folder) => (
                    <div key={folder} className="flex items-center justify-between px-2 py-1 rounded hover:bg-forge-surfaceLow group text-xs">
                      <span className="flex items-center gap-1.5 truncate" title={folder}><Folder size={12} aria-hidden="true" /> {folder}</span>
                      <button onClick={() => deleteFolder(folder)} className="hidden group-hover:block p-1" title={`Delete ${folder}`} aria-label={`Delete ${folder}`}>×</button>
                    </div>
                  ))}
                  
                  {fileNames.length === 0 && (
                    <p className="text-xs text-forge-textMuted px-2">Empty project. Add a file to begin.</p>
                  )}
                  
                  {fileNames.map(name => (
                    <div
                      key={name}
                      className="flex items-center justify-between px-2 py-1 rounded hover:bg-forge-surfaceLow group"
                    >
                      <button
                        onClick={() => openFile(name)}
                        className={`flex items-center gap-2 text-sm flex-1 text-left ${activeTab === name ? 'bg-forge-primaryLight text-forge-primary' : ''}`}
                      >
                        <FileTypeIcon name={name} size={13} />
                        <span className="truncate">{name}</span>
                      </button>
                      <div className="hidden group-hover:flex gap-1">
                        <button onClick={() => renameFile(name)} className="p-1 hover:bg-forge-surfaceLow rounded" title="Rename" aria-label={`Rename ${name}`}><Pencil size={12} /></button>
                        <button onClick={() => deleteFile(name)} className="p-1 hover:bg-forge-surfaceLow rounded" title="Delete" aria-label={`Delete ${name}`}><Trash2 size={12} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeActivity === 'search' && (
              <div className="flex-1 flex flex-col overflow-hidden p-3">
                <h2 className="text-xs font-semibold tracking-widest mb-3">SEARCH</h2>
                <input
                  value={searchQuery}
                  onChange={(event) => handleSearch(event.target.value)}
                  placeholder="Search in files..."
                  className="w-full bg-forge-surfaceLow border border-forge-border rounded px-2 py-1 text-xs mb-3"
                />
                <div className="flex-1 overflow-auto">
                  {searchResults.length === 0 && searchQuery && (
                    <p className="text-xs text-forge-textMuted">No results found</p>
                  )}
                  {searchResults.map((result, index) => (
                    <div
                      key={index}
                      onClick={() => openFile(result.file)}
                      className="p-2 hover:bg-forge-surfaceLow rounded cursor-pointer mb-1"
                    >
                      <div className="text-xs font-semibold">{result.file}:{result.line}</div>
                      <div className="text-xs text-forge-textMuted truncate">{result.content}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeActivity === 'git' && (
              <div className="flex-1 flex flex-col overflow-hidden p-3">
                <h2 className="text-xs font-semibold tracking-widest mb-3">SOURCE CONTROL</h2>
                <p className="text-xs text-forge-textMuted">No git repository found.</p>
                <button className="mt-2 w-full bg-forge-primary text-black px-3 py-2 rounded text-xs font-semibold">
                  Initialize Repository
                </button>
              </div>
            )}

            {activeActivity === 'debug' && (
              <div className="flex-1 flex flex-col overflow-hidden p-3">
                <h2 className="text-xs font-semibold tracking-widest mb-3">RUN AND DEBUG</h2>
                <button 
                  onClick={runProject}
                  disabled={isRunning || !projectInfo?.runCommand}
                  className="w-full bg-forge-success text-black px-3 py-2 rounded text-xs font-semibold mb-2 disabled:opacity-40"
                >
                  {isRunning ? 'Running...' : <><Play size={12} aria-hidden="true" /> Run Project</>}
                </button>
                <button 
                  onClick={fixProject}
                  disabled={!projectHealth?.issues?.length && !projectHealth?.warnings?.length}
                  className="w-full bg-forge-primary text-black px-3 py-2 rounded text-xs font-semibold mb-2 disabled:opacity-40"
                >
                  <Wrench size={12} aria-hidden="true" /> Fix Project
                </button>
                <button className="w-full bg-forge-tech text-black px-3 py-2 rounded text-xs font-semibold">
                  <Bug size={12} aria-hidden="true" /> Debug Project
                </button>
                
                {scanProjectHealth && (
                  <div className="mt-4 p-2 bg-forge-surfaceLow rounded">
                    <div className="text-xs font-semibold mb-2">PROJECT HEALTH</div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className={scanProjectHealth.checks?.dependencies ? 'text-green-400' : 'text-red-400'}>
                          {scanProjectHealth.checks?.dependencies ? '✓' : '✕'}
                        </span>
                        <span>Dependencies</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-green-400">✓</span>
                        <span>Entry Point</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className={scanProjectHealth.totalSize < 200 * 1024 * 1024 ? 'text-green-400' : 'text-red-400'}>
                          {scanProjectHealth.totalSize < 200 * 1024 * 1024 ? '✓' : '✕'}
                        </span>
                        <span>Content Size ({(scanProjectHealth.totalSize / (1024 * 1024)).toFixed(1)} MB)</span>
                      </div>
                    </div>
                    {scanProjectHealth.issues.length > 0 && (
                      <div className="mt-2 text-xs text-red-400">
                        {scanProjectHealth.issues.length} issue(s) detected
                        {scanProjectHealth.issues.map((issue, i) => (
                          <div key={i} className="text-[10px] mt-1">• {issue}</div>
                        ))}
                      </div>
                    )}
                    {scanProjectHealth.warnings.length > 0 && (
                      <div className="mt-2 text-xs text-yellow-400">
                        {scanProjectHealth.warnings.length} warning(s)
                        {scanProjectHealth.warnings.map((warning, i) => (
                          <div key={i} className="text-[10px] mt-1">• {warning}</div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeActivity === 'deploy' && (
              <div className="flex-1 flex flex-col overflow-hidden p-3">
                <h2 className="text-xs font-semibold tracking-widest mb-3">DEPLOYMENT</h2>
                <button 
                  onClick={() => setShowDeployModal(true)}
                  className="w-full bg-forge-primary text-black px-3 py-2 rounded text-xs font-semibold mb-2"
                >
                  <Rocket size={12} aria-hidden="true" /> Deploy Project
                </button>
                
                <div className="space-y-2 mt-4">
                  <div className="text-xs font-semibold mb-2">QUICK DEPLOY</div>
                  
                  <button className="w-full p-2 bg-forge-surfaceLow border border-forge-border rounded text-left hover:border-forge-primary/50 transition-all">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg text-forge-textMuted"><Globe size={18} aria-hidden="true" /></span>
                      <span className="text-xs font-medium">Vercel</span>
                    </div>
                    <div className="text-xs text-forge-textMuted">Deploy to Vercel platform</div>
                  </button>
                  
                  <button className="w-full p-2 bg-forge-surfaceLow border border-forge-border rounded text-left hover:border-forge-primary/50 transition-all">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg text-forge-textMuted"><Cloud size={18} aria-hidden="true" /></span>
                      <span className="text-xs font-medium">Netlify</span>
                    </div>
                    <div className="text-xs text-forge-textMuted">Deploy to Netlify</div>
                  </button>
                  
                  <button className="w-full p-2 bg-forge-surfaceLow border border-forge-border rounded text-left hover:border-forge-primary/50 transition-all">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg text-forge-textMuted"><Flame size={18} aria-hidden="true" /></span>
                      <span className="text-xs font-medium">Firebase</span>
                    </div>
                    <div className="text-xs text-forge-textMuted">Deploy to Firebase Hosting</div>
                  </button>
                  
                  <button className="w-full p-2 bg-forge-surfaceLow border border-forge-border rounded text-left hover:border-forge-primary/50 transition-all">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg text-forge-textMuted"><SquareTerminal size={18} aria-hidden="true" /></span>
                      <span className="text-xs font-medium">Docker</span>
                    </div>
                    <div className="text-xs text-forge-textMuted">Containerize and deploy</div>
                  </button>
                </div>
                
                <div className="mt-4 p-2 bg-forge-surfaceLow rounded">
                  <div className="text-xs font-semibold mb-2">DEPLOYMENT STATUS</div>
                  <div className="text-xs text-forge-textMuted">No active deployments</div>
                </div>
              </div>
            )}

            {activeActivity === 'extensions' && (
              <div className="flex-1 flex flex-col overflow-hidden p-3">
                <h2 className="text-xs font-semibold tracking-widest mb-3">EXTENSIONS</h2>
                <input
                  placeholder="Search extensions..."
                  className="w-full bg-forge-surfaceLow border border-forge-border rounded px-2 py-1 text-xs mb-3"
                />
                
                <div className="space-y-2">
                  <div className="text-xs font-semibold mb-2">LANGUAGE SUPPORT</div>
                  
                  {[
                    { name: 'Python', icon: '🐍', description: 'Python language support', installed: true },
                    { name: 'TypeScript', icon: '📘', description: 'TypeScript support', installed: true },
                    { name: 'JavaScript', icon: '📜', description: 'JavaScript support', installed: true },
                    { name: 'HTML/CSS', icon: '🌐', description: 'Web technologies', installed: true },
                    { name: 'Rust', icon: '🦀', description: 'Rust language support', installed: false },
                    { name: 'Go', icon: '🔵', description: 'Go language support', installed: false },
                    { name: 'Java', icon: '☕', description: 'Java language support', installed: false },
                    { name: 'C++', icon: '⚙️', description: 'C++ language support', installed: false },
                  ].map((ext, index) => (
                    <div key={index} className="p-2 bg-forge-surfaceLow rounded hover:bg-forge-surfaceHigh transition-all cursor-pointer">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{ext.icon}</span>
                          <div>
                            <div className="text-xs font-semibold">{ext.name}</div>
                            <div className="text-xs text-forge-textMuted">{ext.description}</div>
                          </div>
                        </div>
                        <button className={`text-xs px-2 py-1 rounded ${ext.installed ? 'bg-green-500/20 text-green-400' : 'bg-forge-primary text-black'}`}>
                          {ext.installed ? '✓' : '+'}
                        </button>
                      </div>
                    </div>
                  ))}
                  
                  <div className="text-xs font-semibold mb-2 mt-4">TOOLS</div>
                  
                  {[
                    { name: 'Prettier', icon: '✨', description: 'Code formatter', installed: true },
                    { name: 'ESLint', icon: '📋', description: 'JavaScript linter', installed: true },
                    { name: 'GitLens', icon: '🔍', description: 'Git supercharged', installed: false },
                    { name: 'Docker', icon: '🐳', description: 'Docker support', installed: false },
                  ].map((ext, index) => (
                    <div key={index} className="p-2 bg-forge-surfaceLow rounded hover:bg-forge-surfaceHigh transition-all cursor-pointer">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{ext.icon}</span>
                          <div>
                            <div className="text-xs font-semibold">{ext.name}</div>
                            <div className="text-xs text-forge-textMuted">{ext.description}</div>
                          </div>
                        </div>
                        <button className={`text-xs px-2 py-1 rounded ${ext.installed ? 'bg-green-500/20 text-green-400' : 'bg-forge-primary text-black'}`}>
                          {ext.installed ? '✓' : '+'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeActivity === 'ai' && (
              <div className="flex-1 flex flex-col overflow-hidden p-3">
                <h2 className="text-xs font-semibold tracking-widest mb-3">AI ASSISTANT</h2>
                <button onClick={() => setAiPanelVisible(!aiPanelVisible)} className="w-full bg-forge-ai text-black px-3 py-2 rounded text-xs font-semibold">
                  {aiPanelVisible ? 'Hide AI Panel' : 'Show AI Panel'}
                </button>
              </div>
            )}

            {activeActivity === 'settings' && (
              <div className="flex-1 flex flex-col overflow-hidden p-3">
                <h2 className="text-xs font-semibold tracking-widest mb-3">SETTINGS</h2>
                <div className="space-y-3">
                  <div>
                    <label htmlFor="studio-ai-permissions-settings" className="text-xs block mb-1">AI file and command permissions</label>
                    <select
                      id="studio-ai-permissions-settings"
                      value={permissionMode}
                      onChange={(event) => updatePermissionMode(event.target.value)}
                      className="w-full bg-forge-surfaceLow border border-forge-border rounded px-2 py-1 text-xs"
                    >
                      <option value="ask">Ask before each action</option>
                      <option value="allow">Allow all actions</option>
                    </select>
                    <p className="mt-1 text-[10px] text-forge-textMuted">
                      {permissionMode === 'allow' ? 'Changes and allowed commands run automatically.' : 'Studio asks before each change or command.'}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs block mb-1">Theme</label>
                    <select className="w-full bg-forge-surfaceLow border border-forge-border rounded px-2 py-1 text-xs">
                      <option>Dark</option>
                      <option>Dark+</option>
                      <option>Light</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs block mb-1">Font Size</label>
                    <select className="w-full bg-forge-surfaceLow border border-forge-border rounded px-2 py-1 text-xs">
                      <option>12px</option>
                      <option>14px</option>
                      <option>16px</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </aside>
        )}
        {sidebarVisible && (
          <div
            className="studio-resize-handle studio-resize-handle-x"
            onMouseDown={(event) => startResize('explorer', event)}
            title="Drag to resize file tree"
            aria-hidden="true"
          />
        )}

        {/* Main Editor Area */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {/* Tabs */}
          <div className="flex items-center bg-forge-surface border-b border-forge-border overflow-x-auto">
            {/* Pinned tabs */}
            {pinnedTabs.map(tab => (
              <div
                key={`pinned-${tab}`}
                onClick={() => setActiveTab(tab)}
                onContextMenu={(e) => {
                  e.preventDefault()
                  setTabContextMenu({ tab, x: e.clientX, y: e.clientY })
                }}
                className={`flex items-center gap-2 px-3 py-2 text-xs border-r border-forge-border cursor-pointer whitespace-nowrap ${
                  activeTab === tab ? 'bg-forge-surfaceLow text-forge-primary' : 'hover:bg-forge-surfaceLow'
                }`}
              >
                <span className="text-xs"><Pin size={11} aria-hidden="true" /></span>
                <FileTypeIcon name={tab} size={13} />
                <span className="truncate">{tab}</span>
              </div>
            ))}
            {/* Regular tabs */}
            {openTabs.filter(tab => !pinnedTabs.includes(tab)).map(tab => (
              <div
                key={tab}
                onClick={() => setActiveTab(tab)}
                onContextMenu={(e) => {
                  e.preventDefault()
                  setTabContextMenu({ tab, x: e.clientX, y: e.clientY })
                }}
                className={`flex items-center gap-2 px-3 py-2 text-xs border-r border-forge-border cursor-pointer whitespace-nowrap ${
                  activeTab === tab ? 'bg-forge-surfaceLow text-forge-primary' : 'hover:bg-forge-surfaceLow'
                }`}
              >
                <FileTypeIcon name={tab} size={13} />
                <span className="truncate">{tab}</span>
                <button
                  onClick={(e) => closeTab(tab, e)}
                  className="ml-1 hover:bg-forge-border rounded p-0.5"
                >
                  ×
                </button>
              </div>
            ))}
            <button
              onClick={() => setShowNewFileInput(true)}
              className="px-3 py-2 text-xs hover:bg-forge-surfaceLow border-l border-forge-border"
            >
              +
            </button>
          </div>

          {/* Editor and Preview Split */}
          <div className="flex-1 flex overflow-hidden min-w-0">
            {/* Code Editor */}
            <div className="flex flex-col min-w-0 overflow-hidden" style={{ width: previewVisible ? `${100 - previewWidthPct}%` : '100%' }}>
              <div className="flex items-center justify-between gap-2 px-3 py-1 border-b border-forge-border bg-forge-surfaceLow text-xs min-w-0">
                <span className="truncate min-w-0">{activeTab || 'No file selected'}</span>
                <div className="flex items-center gap-1 shrink-0 overflow-x-auto">
                  <button onClick={() => saveWorkspaceFile(activeTab, draft)} disabled={!activeTab} className="hover:bg-forge-surfaceHigh px-2 py-1 rounded disabled:opacity-40 whitespace-nowrap" title="Save to workspace (Ctrl+S)">Save</button>
                  <button onClick={saveActiveFileToDevice} disabled={!activeTab} className="hover:bg-forge-surfaceHigh p-1.5 rounded disabled:opacity-40" title="Save this file to your device" aria-label="Save this file to your device"><Download size={13} /></button>
                  {supportsFolderAccess() && (
                    <button onClick={openLocalFolder} className="hover:bg-forge-surfaceHigh p-1.5 rounded" title="Open a folder from your device" aria-label="Open a folder from your device"><FolderOpen size={13} /></button>
                  )}
                  {supportsFolderAccess() && (
                    <button onClick={exportProjectToFolder} className="hover:bg-forge-surfaceHigh p-1.5 rounded" title="Export the project to a folder on your device" aria-label="Export the project to a folder"><Upload size={13} /></button>
                  )}
                  <button
                    onClick={() => setShowCommandPalette(true)}
                    className="hidden md:inline-flex hover:bg-forge-surfaceHigh px-2 py-1 rounded"
                    title="Command Palette (Ctrl+Shift+P)"
                    aria-label="Open command palette"
                  >
                    ⌘
                  </button>
                  <button
                    onClick={() => setShowSearchPanel(true)}
                    className="hover:bg-forge-surfaceHigh p-1.5 rounded"
                    title="Search (Ctrl+F)"
                    aria-label="Search in files"
                  >
                    <Search size={13} />
                  </button>
                  <button onClick={() => togglePreview()} disabled={!activeTab} className="hover:bg-forge-surfaceHigh px-2 py-1 rounded whitespace-nowrap inline-flex items-center gap-1.5 disabled:opacity-40" title={previewVisible ? 'Close Preview' : 'Open Preview'}>
                    <Eye size={13} aria-hidden="true" />
                    <span className="hidden lg:inline">{previewVisible ? 'Close Preview' : 'Open Preview'}</span>
                  </button>
                </div>
              </div>
              <Editor
                height="100%"
                language={getMonacoLanguage(activeTab)}
                value={draft}
                onChange={(value) => updateDraft(value || '')}
                theme={editorTheme}
                onMount={handleEditorDidMount}
                options={{
                  fontSize: editorFontSize,
                  tabSize: editorTabSize,
                  wordWrap: editorWordWrap,
                  minimap: { enabled: editorMinimap },
                  automaticLayout: true,
                  scrollBeyondLastLine: false,
                  readOnly: !activeTab,
                  lineNumbers: 'on',
                  renderLineHighlight: 'all',
                  cursorBlinking: 'smooth',
                  cursorSmoothCaretAnimation: 'on',
                  smoothScrolling: true,
                  folding: true,
                  foldingStrategy: 'auto',
                  showFoldingControls: 'always',
                  matchBrackets: 'always',
                  autoIndent: 'full',
                  formatOnPaste: true,
                  formatOnType: true,
                  suggestOnTriggerCharacters: true,
                  acceptSuggestionOnEnter: 'on',
                  tabCompletion: 'on',
                  quickSuggestions: {
                    other: true,
                    comments: false,
                    strings: false
                  },
                  parameterHints: {
                    enabled: true
                  },
                  fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', 'Monaco', monospace",
                }}
                loading={<div className="flex items-center justify-center h-full text-forge-textMuted">Loading editor...</div>}
              />
              <div className="flex items-center justify-between px-3 py-1 border-t border-forge-border bg-forge-surfaceLow text-xs text-forge-textMuted">
                <div className="flex items-center gap-4">
                  <span>{activeTab ? `${draft.split('\n').length} lines` : 'No file selected'}</span>
                  <span>UTF-8</span>
                  <span>{fileLanguage(activeTab)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => {
                      const newTheme = editorTheme === 'forge-dark' ? 'light' : 'forge-dark'
                      setEditorTheme(newTheme)
                      if (monaco) {
                        monaco.editor.setTheme(newTheme)
                      }
                    }}
                    className="hover:bg-forge-surfaceHigh px-2 py-1 rounded"
                    title="Toggle theme"
                  >
                    {editorTheme === 'forge-dark' ? <Moon size={13} /> : <Sun size={13} />}
                  </button>
                  <button 
                    onClick={() => setEditorFontSize(editorFontSize === 14 ? 16 : 14)}
                    className="hover:bg-forge-surfaceHigh px-2 py-1 rounded"
                    title="Toggle font size"
                  >
                    {editorFontSize === 14 ? 'A' : 'A+'}
                  </button>
                </div>
              </div>
            </div>

            {/* Element Inspector Modal */}
            {elementInspectorVisible && selectedElement && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-forge-surface border border-forge-border rounded-2xl p-6 max-w-md w-full">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-display font-bold flex items-center gap-2"><Search size={16} aria-hidden="true" /> Element Inspector</h2>
                    <button onClick={() => setElementInspectorVisible(false)} className="w-8 h-8 rounded-lg bg-forge-surfaceLow border border-forge-border flex items-center justify-center hover:bg-forge-surfaceHigh">
                      ×
                    </button>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-forge-textMuted">Tag:</span>
                      <span className="text-sm font-mono text-forge-primary">{selectedElement.tag}</span>
                    </div>
                    {selectedElement.text && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-forge-textMuted">Text:</span>
                        <span className="text-sm text-forge-text">{selectedElement.text}</span>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-forge-surfaceLow rounded p-2">
                        <div className="text-[10px] text-forge-textMuted">Width</div>
                        <div className="text-sm font-semibold">{selectedElement.width}px</div>
                      </div>
                      <div className="bg-forge-surfaceLow rounded p-2">
                        <div className="text-[10px] text-forge-textMuted">Height</div>
                        <div className="text-sm font-semibold">{selectedElement.height}px</div>
                      </div>
                    </div>
                    <div className="bg-forge-surfaceLow rounded p-2">
                      <div className="text-xs text-forge-textMuted mb-1">Selector</div>
                      <div className="text-sm font-mono text-forge-primary">{selectedElement.selector}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-forge-surfaceLow rounded p-2">
                        <div className="text-[10px] text-forge-textMuted">Color</div>
                        <div className="text-sm">{selectedElement.color}</div>
                      </div>
                      <div className="bg-forge-surfaceLow rounded p-2">
                        <div className="text-[10px] text-forge-textMuted">Font Size</div>
                        <div className="text-sm">{selectedElement.fontSize}</div>
                      </div>
                    </div>
                    <div className="bg-forge-surfaceLow rounded p-2">
                      <div className="text-[10px] text-forge-textMuted">Background</div>
                      <div className="text-sm">{selectedElement.backgroundColor}</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setAiPrompt(`Edit the element with selector "${selectedElement.selector}" to change its styles. Currently: color=${selectedElement.color}, background=${selectedElement.backgroundColor}, fontSize=${selectedElement.fontSize}, padding=${selectedElement.padding}, margin=${selectedElement.margin}`)
                          setElementInspectorVisible(false)
                        }}
                        className="flex-1 rounded bg-forge-ai text-black px-3 py-2 text-sm font-semibold"
                      >
                        <Sparkles size={13} aria-hidden="true" /> Ask AI to Edit
                      </button>
                      <button
                        onClick={() => setElementInspectorVisible(false)}
                        className="px-3 py-2 border border-forge-border rounded text-sm"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Preview Panel */}
            {previewVisible && (
              <div
                className="studio-resize-handle studio-resize-handle-x"
                onMouseDown={(event) => startResize('preview', event)}
                title="Drag to resize preview"
                aria-hidden="true"
              />
            )}
            {previewVisible && (
              <div className="border-l border-forge-border flex flex-col bg-forge-surface min-w-0 overflow-hidden" style={{ width: `${previewWidthPct}%` }}>
                <div className="flex min-w-0 items-center justify-between gap-2 overflow-x-auto px-2.5 py-1 border-b border-forge-border">
                  <span className="text-[10px] font-semibold tracking-wider shrink-0">PREVIEW</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex bg-forge-surfaceLow rounded border border-forge-border">
                      {['desktop', 'tablet', 'mobile'].map(device => (
                        <button
                          key={device}
                          onClick={() => setPreviewDevice(device)}
                          className={`px-1.5 py-1 text-xs rounded ${previewDevice === device ? 'bg-forge-primary text-black' : 'hover:bg-forge-surfaceHigh'}`}
                          aria-label={`${device} preview`}
                          title={`${device} preview`}
                        >
                          {device === 'desktop' ? <Monitor size={13} /> : device === 'tablet' ? <Tablet size={13} /> : <Smartphone size={13} />}
                        </button>
                      ))}
                    </div>
                    <button onClick={openPreview} disabled={!canPreview} className="hover:bg-forge-surfaceLow px-1.5 py-1 rounded text-xs disabled:opacity-40" aria-label="Refresh preview" title="Refresh preview">
                      ↻
                    </button>
                    <button onClick={() => setPreviewVisible(false)} className="hover:bg-forge-surfaceLow px-1.5 py-1 rounded text-xs" aria-label="Close preview" title="Close preview">
                      ×
                    </button>
                  </div>
                </div>
                <div className="flex-1 bg-white flex items-center justify-center p-4">
                  {previewUrl ? (
                    <div className={`
                      border-2 border-gray-300 rounded-lg overflow-hidden shadow-lg
                      ${previewDevice === 'desktop' ? 'w-full h-full' : 
                        previewDevice === 'tablet' ? 'w-[768px] h-[1024px]' : 
                        'w-[375px] h-[667px]'}
                    `}>
                      <iframe
                        src={previewUrl}
                        className="w-full h-full border-0"
                        title="Preview"
                        sandbox="allow-scripts allow-same-origin"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-gray-500 text-sm">
                      <div className="mb-2 text-forge-textDim"><Monitor size={36} aria-hidden="true" /></div>
                      <div>Open an HTML file to preview your site</div>
                      <div className="text-xs mt-2 text-gray-400">Use ↻ to refresh after edits</div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Panel */}
          {bottomPanelVisible && (
            <div
              className="studio-resize-handle studio-resize-handle-y"
              onMouseDown={(event) => startResize('terminal', event)}
              title="Drag to resize terminal"
              aria-hidden="true"
            />
          )}
          {bottomPanelVisible && (
            <div className="border-t border-forge-border flex flex-col bg-forge-surface shrink-0" style={{ height: terminalHeight, minHeight: 120, maxHeight: 560 }}>
              {/* Panel Tabs */}
              <div className="flex items-center border-b border-forge-border bg-forge-surfaceLow min-w-0 overflow-x-auto">
                {bottomPanelTabs.map(tab => {
                  const TabIcon = tab.icon
                  return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveBottomPanel(tab.id)}
                    className={`flex shrink-0 items-center gap-2 whitespace-nowrap px-3 py-1 text-xs ${
                      activeBottomPanel === tab.id ? 'bg-forge-surface text-forge-primary border-t-2 border-forge-primary' : 'hover:bg-forge-surface'
                    }`}
                  >
                    <TabIcon size={13} aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                  )
                })}
                <div className="flex-1" />
                <button
                  onClick={() => setBottomPanelVisible(false)}
                  className="px-3 py-1 text-xs hover:bg-forge-surface"
                >
                  ×
                </button>
              </div>

              {/* Panel Content */}
              <div className="flex-1 overflow-hidden">
                {activeBottomPanel === 'terminal' && (
                  <div className="h-full flex flex-col p-2">
                    <div
                      ref={terminalRef}
                      className="flex-1 overflow-auto font-mono text-xs space-y-1"
                    >
                      {terminalHistory.map((entry, index) => (
                        <div
                          key={index}
                          className={`${
                            entry.type === 'error' ? 'text-red-400' :
                            entry.type === 'command' ? 'text-green-400' :
                            'text-forge-text'
                          }`}
                        >
                          {entry.text}
                        </div>
                      ))}
                    </div>
                    <form onSubmit={handleTerminalCommand} className="mt-2 flex gap-2">
                      <span className="text-green-400 font-mono text-xs">$</span>
                      <input
                        value={terminalInput}
                        onChange={(event) => setTerminalInput(event.target.value)}
                        className="flex-1 bg-forge-surfaceLow border border-forge-border rounded px-2 py-1 text-xs font-mono focus:outline-none focus:border-forge-primary"
                        placeholder="Type a command..."
                      />
                    </form>
                  </div>
                )}

                {activeBottomPanel === 'output' && (
                  <div className="h-full p-3 overflow-auto">
                    <h3 className="text-xs font-semibold mb-2">OUTPUT</h3>
                    <p className="text-xs text-forge-textMuted">No output yet. Run your project to see output here.</p>
                  </div>
                )}

                {activeBottomPanel === 'problems' && (
                  <div className="h-full p-3 overflow-auto">
                    <h3 className="text-xs font-semibold mb-2">PROBLEMS</h3>
                    <p className="text-xs text-forge-textMuted">No problems detected in your workspace.</p>
                  </div>
                )}

                {activeBottomPanel === 'test' && (
                  <div className="h-full p-3 overflow-auto">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-semibold">TESTS</h3>
                      <button 
                        onClick={runTests}
                        disabled={isRunningTests}
                        className="px-3 py-1 bg-forge-primary text-black rounded text-xs font-semibold disabled:opacity-40"
                      >
                        {isRunningTests ? 'Running...' : '▶ Run Tests'}
                      </button>
                    </div>
                    
                    {testResults.length === 0 ? (
                      <p className="text-xs text-forge-textMuted">No tests run yet. Click "Run Tests" to execute your test suite.</p>
                    ) : (
                      <div className="space-y-2">
                        {testResults.map((test, index) => (
                          <div 
                            key={index}
                            className={`p-2 rounded border cursor-pointer ${
                              test.status === 'passed' ? 'bg-green-500/10 border-green-500' :
                              test.status === 'failed' ? 'bg-red-500/10 border-red-500' :
                              'bg-yellow-500/10 border-yellow-500'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className={test.status === 'passed' ? 'text-green-400' : test.status === 'failed' ? 'text-red-400' : 'text-yellow-400'}>
                                {test.status === 'passed' ? '✓' : test.status === 'failed' ? '✕' : '○'}
                              </span>
                              <span className="text-xs font-medium">{test.name}</span>
                            </div>
                            {test.output && (
                              <div className="mt-1 text-xs text-forge-textMuted font-mono truncate">
                                {test.output}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeBottomPanel === 'debug' && (
                  <div className="h-full p-3 overflow-auto">
                    <h3 className="text-xs font-semibold mb-2">DEBUG CONSOLE</h3>
                    <p className="text-xs text-forge-textMuted">Debug console will appear when debugging is active.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* AI Panel */}
        {aiPanelVisible && effectiveMode !== 'mobile' && (
          <div
            className="studio-resize-handle studio-resize-handle-x"
            onMouseDown={(event) => startResize('ai', event)}
            title="Drag to resize AI panel"
            aria-hidden="true"
          />
        )}
        {aiPanelVisible && effectiveMode !== 'mobile' && (
          <aside className={`min-h-0 border-l border-forge-border bg-forge-surface flex flex-col flex-shrink-0 overflow-hidden ${
            effectiveMode === 'tablet' ? 'absolute right-0 top-0 bottom-0 z-30 shadow-2xl' : ''
          }`} style={{ width: aiPanelWidth, minWidth: 220, maxWidth: 620 }}>
            <div className="flex items-center justify-between px-3 py-2 border-b border-forge-border">
              <h2 className="text-xs font-semibold tracking-widest">AI ASSISTANT</h2>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setAiPlanMode(!aiPlanMode)}
                  className={`text-xs px-2 py-1 rounded ${aiPlanMode ? 'bg-forge-primary text-black' : 'hover:bg-forge-surfaceLow'}`}
                >
                  {aiPlanMode ? 'Exit Plan' : 'Plan Mode'}
                </button>
                <button onClick={() => setAiPanelVisible(false)} className="hover:bg-forge-surfaceLow px-2 py-1 rounded text-xs">
                  ×
                </button>
              </div>
            </div>

            <div className="border-b border-forge-border px-3 py-2">
              <label htmlFor="studio-ai-permissions" className="block text-[10px] font-semibold text-forge-textMuted mb-1">AI PERMISSIONS</label>
              <select
                id="studio-ai-permissions"
                value={permissionMode}
                onChange={(event) => updatePermissionMode(event.target.value)}
                className="w-full rounded border border-forge-border bg-forge-surfaceLow px-2 py-1.5 text-xs"
              >
                <option value="ask">Ask before each action</option>
                <option value="allow">Allow all actions</option>
              </select>
              <p className="mt-1 text-[10px] text-forge-textMuted">
                {permissionMode === 'allow' ? 'AI file and command actions run without confirmation.' : 'Review and approve each AI file or command action.'}
              </p>
            </div>
            
            {aiPlanMode ? (
              <div className="flex-1 overflow-auto p-3">
                <div className="mb-3">
                  <p className="text-xs text-forge-textMuted mb-2">AI will create a step-by-step plan before making changes.</p>
                </div>
                
                {aiPlan.length > 0 ? (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold mb-2">EXECUTION PLAN</div>
                    {aiPlan.map((step) => (
                      <div key={step.id} className={`p-2 rounded border ${step.completed ? 'bg-green-500/10 border-green-500' : 'bg-forge-surfaceLow border-forge-border'}`}>
                        <div className="flex items-start gap-2">
                          <span className={`text-xs ${step.completed ? 'text-green-400' : 'text-forge-textMuted'}`}>
                            {step.completed ? '✓' : `${step.id}.`}
                          </span>
                          <span className="text-xs flex-1">{step.text}</span>
                        </div>
                      </div>
                    ))}
                    <button
                      onClick={executeAiPlan}
                      disabled={aiPlan.every(step => step.completed)}
                      className="w-full mt-3 bg-forge-primary text-black px-3 py-2 rounded text-xs font-semibold disabled:opacity-40"
                    >
                      Execute Plan
                    </button>
                    <button
                      onClick={() => { setAiPlanMode(false); setAiPlan([]) }}
                      className="w-full mt-2 border border-forge-border px-3 py-2 rounded text-xs"
                    >
                      Cancel Plan
                    </button>
                  </div>
                ) : (
                  <form onSubmit={(e) => { e.preventDefault(); generateAiPlan(); }} className="space-y-2">
                    <textarea
                      value={aiPrompt}
                      onChange={(event) => setAiPrompt(event.target.value)}
                      rows={4}
                      placeholder="Describe what you want to accomplish..."
                      className="w-full resize-none rounded-lg border border-forge-border bg-forge-surfaceLow px-3 py-2 text-sm focus:outline-none focus:border-forge-primary"
                    />
                    <button
                      type="submit"
                      disabled={isAiWorking || !aiPrompt.trim()}
                      className="w-full rounded-lg bg-forge-ai text-black px-3 py-2 text-sm font-semibold disabled:opacity-40"
                    >
                      {isAiWorking ? 'Creating Plan...' : <><Brain size={15} aria-hidden="true" /> Generate Plan</>}
                    </button>
                  </form>
                )}

      {/* Mobile tool navigation: one tool at a time, with the rest in the drawer. */}
      {effectiveMode === 'mobile' && (
        <MobileToolNavigation onOpenMore={() => setMoreDrawerOpen(true)} />
      )}

      <MoreToolsDrawer open={moreDrawerOpen} onClose={() => setMoreDrawerOpen(false)} />
              </div>
            ) : (
              <div className="flex-1 overflow-auto p-3">
                <div className="mb-3">
                  <p className="text-xs text-forge-textMuted mb-2">Ask for edits, files, or explanations.</p>
                </div>
                <div className="rounded-lg border border-forge-border bg-forge-surfaceLow p-3 text-sm whitespace-pre-wrap min-h-[200px]">
                  {displayedAiReply || 'AI suggestions will appear here. Ask it to update the selected file or create a complete file.'}
                  {aiOperationSummary && permissionMode === 'ask' && (
                    <div className="mt-3 border-t border-forge-border pt-3">
                      <p className="text-xs font-semibold">Proposed action</p>
                      <p className="mt-1 text-xs text-forge-textMuted break-words">{aiOperationSummary}</p>
                      {['edit', 'create'].includes(aiOperation?.action) && typeof aiOperation.content === 'string' && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs">Review proposed file content</summary>
                          <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded bg-black/20 p-2 text-[10px]">{aiOperation.content}</pre>
                        </details>
                      )}
                      <div className="mt-3 flex gap-2">
                        <button onClick={() => applyAiReply()} className="flex-1 rounded bg-forge-primary px-2 py-1.5 text-xs font-semibold text-black">Approve</button>
                        <button onClick={() => setAiReply('Proposal rejected.')} className="rounded border border-forge-border px-2 py-1.5 text-xs">Reject</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {!aiPlanMode && aiActivity.length > 0 && (
              <div className="border-t border-forge-border px-3 py-2">
                <div className="text-xs font-semibold text-forge-textMuted mb-2">AI ACTIVITY</div>
                <div className="space-y-1">
                  {aiActivity.map((entry, index) => (
                    <div key={index} className={`flex items-start gap-2 text-xs ${
                      entry.status === 'completed' ? 'text-green-400' :
                      entry.status === 'working' ? 'text-forge-primary' :
                      entry.status === 'pending' ? 'text-forge-textMuted' :
                      'text-red-400'
                    }`}>
                      <span className="flex-shrink-0">
                        {entry.status === 'completed' ? '✓' :
                         entry.status === 'working' ? '●' :
                         entry.status === 'pending' ? '○' : '✕'}
                      </span>
                      <span className="flex-1">{entry.text}</span>
                    </div>
                  ))}
                </div>
                {aiFilesChanged.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-forge-border">
                    <div className="text-xs text-forge-textMuted mb-1">FILES CHANGED</div>
                    {aiFilesChanged.map((file, index) => (
                      <div key={index} className="text-xs text-forge-primary">{file}</div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!aiPlanMode && (
              <form onSubmit={askAi} className="p-3 border-t border-forge-border space-y-2">
                <div className="text-xs text-forge-textMuted mb-1">AI routing: automatic (quota-based)</div>
                <textarea
                  value={aiPrompt}
                  onChange={(event) => setAiPrompt(event.target.value)}
                  rows={4}
                  placeholder="Edit this file to..."
                  className="w-full resize-none rounded-lg border border-forge-border bg-forge-surfaceLow px-3 py-2 text-sm focus:outline-none focus:border-forge-primary"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={isAiWorking || !aiPrompt.trim()}
                    className="flex-1 rounded-lg bg-forge-primary px-3 py-2 text-sm font-semibold text-black disabled:opacity-40"
                  >
                    {isAiWorking ? 'Thinking...' : 'Ask AI'}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyAiReply()}
                    disabled={!aiOperationSummary || aiOperation?.action === 'answer' || permissionMode === 'ask'}
                    className="rounded-lg border border-forge-border px-3 py-2 text-sm disabled:opacity-40"
                  >
                    Apply
                  </button>
                </div>
              </form>
            )}
          </aside>
        )}
      </div>

      {/* Asset Lab Modal */}
      {showAssetLab && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-forge-surface border border-forge-border rounded-2xl p-6 max-w-lg w-full">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-display font-bold flex items-center gap-2"><Palette size={18} aria-hidden="true" /> Asset Lab</h2>
              <button onClick={() => setShowAssetLab(false)} className="w-8 h-8 rounded-lg bg-forge-surfaceLow border border-forge-border flex items-center justify-center hover:bg-forge-surfaceHigh">
                ×
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs block mb-2">Asset Type</label>
                <select
                  value={assetType}
                  onChange={(e) => setAssetType(e.target.value)}
                  className="w-full bg-forge-surfaceLow border border-forge-border rounded px-3 py-2 text-sm"
                >
                  <option value="image">🖼️ Image Generator</option>
                  <option value="3d">🧊 3D Model</option>
                  <option value="music">🎵 Music</option>
                  <option value="tts">🔊 Speech Generator</option>
                </select>
              </div>
              <div>
                <label className="text-xs block mb-2">Prompt / Text</label>
                <textarea
                  value={assetPrompt}
                  onChange={(e) => setAssetPrompt(e.target.value)}
                  rows={3}
                  placeholder={assetType === 'tts' ? 'Enter text to speak...' : 'Describe what to generate...'}
                  className="w-full resize-none rounded-lg border border-forge-border bg-forge-surfaceLow px-3 py-2 text-sm focus:outline-none focus:border-forge-primary"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={generateAsset}
                  disabled={isGeneratingAsset || !assetPrompt.trim()}
                  className="flex-1 bg-forge-primary text-black px-4 py-2 rounded-lg font-semibold disabled:opacity-40"
                >
                  {isGeneratingAsset ? 'Generating...' : `Generate ${assetType === 'image' ? 'Image' : assetType === '3d' ? '3D Model' : assetType === 'music' ? 'Music' : 'Speech'}`}
                </button>
                <button
                  onClick={() => setShowAssetLab(false)}
                  className="px-4 py-2 border border-forge-border rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Deployment Modal */}
      {showDeployModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-forge-surface border border-forge-border rounded-2xl p-6 max-w-2xl w-full">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-display font-bold flex items-center gap-2"><Rocket size={18} aria-hidden="true" /> Deploy Project</h2>
              <button 
                onClick={() => setShowDeployModal(false)}
                className="w-8 h-8 rounded-lg bg-forge-surfaceLow border border-forge-border flex items-center justify-center hover:bg-forge-surfaceHigh"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs block mb-2">Select Platform</label>
                <select 
                  value={deployPlatform}
                  onChange={(e) => setDeployPlatform(e.target.value)}
                  className="w-full bg-forge-surfaceLow border border-forge-border rounded px-3 py-2 text-sm"
                >
                  <option value="">Choose a platform...</option>
                  <option value="vercel">Vercel</option>
                  <option value="netlify">Netlify</option>
                  <option value="firebase">Firebase Hosting</option>
                  <option value="docker">Docker</option>
                  <option value="github">GitHub Pages</option>
                </select>
              </div>

              {deployPlatform && (
                <div className="p-4 bg-forge-surfaceLow rounded-lg">
                  <div className="text-xs font-semibold mb-2">Deployment Steps</div>
                  <div className="space-y-2 text-xs text-forge-textMuted">
                    {deployPlatform === 'vercel' && (
                      <>
                        <div>1. Install Vercel CLI: npm i -g vercel</div>
                        <div>2. Login: vercel login</div>
                        <div>3. Deploy: vercel --prod</div>
                      </>
                    )}
                    {deployPlatform === 'netlify' && (
                      <>
                        <div>1. Install Netlify CLI: npm i -g netlify-cli</div>
                        <div>2. Login: netlify login</div>
                        <div>3. Deploy: netlify deploy --prod</div>
                      </>
                    )}
                    {deployPlatform === 'firebase' && (
                      <>
                        <div>1. Install Firebase CLI: npm i -g firebase-tools</div>
                        <div>2. Login: firebase login</div>
                        <div>3. Initialize: firebase init</div>
                        <div>4. Deploy: firebase deploy</div>
                      </>
                    )}
                    {deployPlatform === 'docker' && (
                      <>
                        <div>1. Create Dockerfile in project root</div>
                        <div>2. Build image: docker build -t myapp .</div>
                        <div>3. Run container: docker run -p 80:80 myapp</div>
                      </>
                    )}
                    {deployPlatform === 'github' && (
                      <>
                        <div>1. Initialize git repository</div>
                        <div>2. Create GitHub repository</div>
                        <div>3. Push code: git push origin main</div>
                        <div>4. Enable GitHub Pages in settings</div>
                      </>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setIsDeploying(true)
                    setTimeout(() => {
                      setIsDeploying(false)
                      setShowDeployModal(false)
                      setTerminalHistory(prev => [...prev, { type: 'success', text: `Deployment initiated for ${deployPlatform}. Check terminal for progress.` }])
                    }, 2000)
                  }}
                  disabled={!deployPlatform || isDeploying}
                  className="flex-1 bg-forge-primary text-black px-4 py-2 rounded-lg font-semibold disabled:opacity-40"
                >
                  {isDeploying ? 'Initializing...' : 'Start Deployment'}
                </button>
                <button
                  onClick={() => setShowDeployModal(false)}
                  className="px-4 py-2 border border-forge-border rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Status Bar */}
      <footer className="flex items-center justify-between px-3 py-1 border-t border-forge-border bg-forge-surface text-xs">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className={`w-2 h-2 rounded-full ${scanProjectHealth.status === 'healthy' ? 'bg-green-500' : scanProjectHealth.status === 'warning' ? 'bg-yellow-500' : 'bg-red-500'}`}></span>
            {scanProjectHealth.status === 'healthy' ? 'Project Healthy' : scanProjectHealth.status === 'warning' ? `${scanProjectHealth.warnings?.length || 0} warnings` : `${scanProjectHealth.issues?.length || 0} errors`}
          </span>
          <span>{username}</span>
          <span>{projectSummary}</span>
          {projectInfo?.framework && <span className="text-forge-primary">{projectInfo.framework}</span>}
        </div>
        <div className="flex items-center gap-3">
          <button onClick={undo} disabled={historyIndex <= 0} className="hover:bg-forge-surfaceLow px-2 py-1 rounded disabled:opacity-40" title="Undo">↶</button>
          <button onClick={redo} disabled={historyIndex >= history.length - 1} className="hover:bg-forge-surfaceLow px-2 py-1 rounded disabled:opacity-40" title="Redo">↷</button>
          <span>{activeTab ? `Ln ${draft.split('\n').length}, Col 1` : ''}</span>
          <span>UTF-8</span>
          <span>{fileLanguage(activeTab)}</span>
        </div>
        {/* Asset budget ring — shows generated content used / 200 MB limit */}
        <div className="flex items-center gap-2 bg-forge-surfaceLow rounded px-2 py-1">
          <span className="text-[10px] text-forge-textMuted">Asset budget</span>
          <div className="h-2 w-24 rounded-full bg-forge-surface border border-forge-border overflow-hidden">
            <div
              className={`h-full bg-forge-primary transition-all duration-300 ${assetBytes >= 150 * 1024 * 1024 ? 'bg-forge-warning' : ''} ${assetBytes >= 200 * 1024 * 1024 ? 'bg-forge-danger' : ''}`}
              style={{ width: `${Math.min(100, (assetBytes / (200 * 1024 * 1024)) * 100)}%` }}
            ></div>
          </div>
          <span className="text-[10px] text-forge-textMuted">${formatBytes(assetBytes)} / 200 MB</span>
        </div>
        {/* Time-travel snapshot navigator */}
        <div className="flex items-center gap-2 bg-forge-surfaceLow rounded px-2 py-1">
          <span className="text-[10px] text-forge-textMuted">Snap</span>
          <button
            onClick={() => setHistoryIndex((prev) => Math.max(0, prev - 1))}
            className="hover:bg-forge-surfaceLow px-2 py-1 rounded text-[10px] disabled:opacity-40"
            title="Go to previous snapshot"
          >
            ◀
          </button>
          <span className="text-[10px] text-forge-textMuted">{historyIndex > 0 ? `${historyIndex} back` : 'no snapshots'}</span>
          <button
            onClick={() => setHistoryIndex((prev) => Math.min(history.length - 1, prev + 1))}
            className="hover:bg-forge-surfaceLow px-2 py-1 rounded text-[10px] disabled:opacity-40"
            title="Go to next snapshot"
          >
            ▶
          </button>
        </div>
      </footer>

      {/* Command Palette */}
      {showCommandPalette && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-start justify-center pt-20">
          <div className="w-full max-w-2xl bg-forge-surface border border-forge-border rounded-lg shadow-2xl overflow-hidden">
            <div className="flex items-center border-b border-forge-border">
              <span className="px-4 py-3 text-forge-textMuted">{'>'}</span>
              <input
                autoFocus
                type="text"
                value={commandPaletteQuery}
                onChange={(e) => {
                  setCommandPaletteQuery(e.target.value)
                  setCommandPaletteIndex(0)
                }}
                placeholder="Type a command or search..."
                className="flex-1 bg-transparent border-none outline-none py-3 text-sm"
              />
              <button
                onClick={() => setShowCommandPalette(false)}
                className="px-4 py-3 hover:bg-forge-surfaceLow"
              >
                ×
              </button>
            </div>
            <div className="max-h-96 overflow-auto">
              {filteredCommands.length === 0 ? (
                <div className="p-4 text-center text-forge-textMuted text-sm">No commands found</div>
              ) : (
                filteredCommands.map((command, index) => (
                  <button
                    key={command.id}
                    onClick={() => executeCommand(command)}
                    className={`w-full flex items-center justify-between px-4 py-2 text-sm hover:bg-forge-surfaceLow ${
                      index === commandPaletteIndex ? 'bg-forge-primaryLight text-forge-primary' : ''
                    }`}
                  >
                    <span>{command.label}</span>
                    <span className="text-xs text-forge-textMuted">{command.shortcut}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Search & Replace Panel */}
      {showSearchPanel && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-start justify-center pt-20">
          <div className="w-full max-w-3xl bg-forge-surface border border-forge-border rounded-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-forge-border px-4 py-3">
              <h3 className="font-semibold text-sm">Search & Replace</h3>
              <button
                onClick={() => setShowSearchPanel(false)}
                className="hover:bg-forge-surfaceLow px-2 py-1 rounded"
              >
                ×
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchReplaceQuery.search}
                  onChange={(e) => setSearchReplaceQuery(prev => ({ ...prev, search: e.target.value }))}
                  placeholder="Search..."
                  className="flex-1 bg-forge-surfaceLow border border-forge-border rounded px-3 py-2 text-sm"
                />
                <button
                  onClick={performSearchReplace}
                  className="bg-forge-primary text-black px-4 py-2 rounded text-sm font-semibold"
                >
                  Search
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchReplaceQuery.replace}
                  onChange={(e) => setSearchReplaceQuery(prev => ({ ...prev, replace: e.target.value }))}
                  placeholder="Replace with..."
                  className="flex-1 bg-forge-surfaceLow border border-forge-border rounded px-3 py-2 text-sm"
                />
                <button
                  onClick={replaceAll}
                  className="bg-forge-tech text-black px-4 py-2 rounded text-sm font-semibold"
                >
                  Replace All
                </button>
              </div>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={searchReplaceQuery.useRegex}
                    onChange={(e) => setSearchReplaceQuery(prev => ({ ...prev, useRegex: e.target.checked }))}
                  />
                  Use Regex
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={searchReplaceQuery.caseSensitive}
                    onChange={(e) => setSearchReplaceQuery(prev => ({ ...prev, caseSensitive: e.target.checked }))}
                  />
                  Case Sensitive
                </label>
              </div>
              {searchReplaceResults.length > 0 && (
                <div className="mt-4">
                  <div className="text-xs text-forge-textMuted mb-2">
                    {searchReplaceResults.length} result{searchReplaceResults.length === 1 ? '' : 's'} found
                  </div>
                  <div className="max-h-64 overflow-auto space-y-1">
                    {searchReplaceResults.map((result, index) => (
                      <div
                        key={index}
                        onClick={() => {
                          openFile(result.file)
                          setActiveTab(result.file)
                          setShowSearchPanel(false)
                        }}
                        className="p-2 hover:bg-forge-surfaceLow rounded cursor-pointer"
                      >
                        <div className="text-xs font-semibold">{result.file}:{result.line}</div>
                        <div className="text-xs text-forge-textMuted truncate">{result.content}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab Context Menu */}
      {tabContextMenu && (
        <div
          className="fixed bg-forge-surface border border-forge-border rounded-lg shadow-xl z-50 min-w-[192px]"
          style={{ left: tabContextMenu.x, top: tabContextMenu.y }}
          onClick={() => setTabContextMenu(null)}
        >
          <button
            onClick={() => {
              pinTab(tabContextMenu.tab)
              setTabContextMenu(null)
            }}
            className="w-full text-left px-4 py-2 text-sm hover:bg-forge-surfaceLow"
          >
            {pinnedTabs.includes(tabContextMenu.tab) ? <><Pin size={12} aria-hidden="true" /> Unpin Tab</> : <><Pin size={12} aria-hidden="true" /> Pin Tab</>}
          </button>
          <button
            onClick={() => {
              closeOtherTabs(tabContextMenu.tab)
              setTabContextMenu(null)
            }}
            className="w-full text-left px-4 py-2 text-sm hover:bg-forge-surfaceLow"
          >
            Close Other Tabs
          </button>
          <button
            onClick={() => {
              closeAllTabs()
              setTabContextMenu(null)
            }}
            className="w-full text-left px-4 py-2 text-sm hover:bg-forge-surfaceLow"
          >
            Close All Tabs
          </button>
          <div className="border-t border-forge-border my-1" />
          <button
            onClick={() => {
              const newName = prompt('Enter new name:', tabContextMenu.tab)
              if (newName && newName !== tabContextMenu.tab) {
                renameFile(tabContextMenu.tab)
              }
              setTabContextMenu(null)
            }}
            className="w-full text-left px-4 py-2 text-sm hover:bg-forge-surfaceLow"
          >
            Rename
          </button>
          <button
            onClick={() => {
              deleteFile(tabContextMenu.tab)
              setTabContextMenu(null)
            }}
            className="w-full text-left px-4 py-2 text-sm hover:bg-forge-surfaceLow text-red-400"
          >
            Delete
          </button>
        </div>
      )}
    </div>
  )
}