import { useState, useEffect, useRef, useCallback } from 'react'
import {
  ArrowUp,
  Brain,
  Check,
  Clock3,
  Code2,
  Copy,
  Image as ImageIcon,
  MessageCircle,
  Mic,
  Paperclip,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react'
import { apiUrl } from '../lib/api.js'
import { loadChatHistory, saveChatHistory, clearChatHistory } from '../lib/chatStorage.js'

// Browser Speech Recognition (STT) - uses built-in Web Speech API (Chrome)
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition

const SESSIONS_KEY = 'vux_chat_sessions'

const codeTokenPattern = /(\/\*[^]*?\*\/|\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:const|let|var|function|return|if|else|for|while|class|import|from|export|async|await|new|true|false|null|undefined|def|print|None|True|False|public|static|void|int|string|boolean)\b|\b\d+(?:\.\d+)?\b)/g

function renderCode(code) {
  return code.split(codeTokenPattern).map((token, index) => {
    let color = ''
    if (/^(\/\/|\/\*|#)/.test(token)) color = 'text-slate-500'
    else if (/^["'`]/.test(token)) color = 'text-emerald-300'
    else if (/^\d/.test(token)) color = 'text-amber-300'
    else if (/^(const|let|var|function|return|if|else|for|while|class|import|from|export|async|await|new|def|public|static|void|int|string|boolean)$/.test(token)) color = 'text-cyan-300'
    else if (/^(true|false|null|undefined|None|True|False)$/.test(token)) color = 'text-violet-300'
    return color ? <span className={color} key={index}>{token}</span> : token
  })
}

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return undefined
    const timer = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {
      /* Selecting the text still works when the clipboard is unavailable. */
    }
  }

  return (
    <div className="chat-code">
      <div className="chat-code-head">
        <span>{language}</span>
        <button type="button" onClick={copy} aria-label="Copy code">
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre><code>{renderCode(code)}</code></pre>
    </div>
  )
}

function renderInline(text, keyPrefix) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={`${keyPrefix}-${index}`}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={`${keyPrefix}-${index}`}>{part.slice(1, -1)}</code>
    }
    return part
  })
}

function renderMessage(content) {
  if (Array.isArray(content)) {
    return content.map((part, index) => {
      if (part?.type === 'image_url' && typeof part.image_url?.url === 'string') {
        return (
          <img
            key={`image-${index}`}
            src={part.image_url.url}
            alt="Generated image"
            loading="lazy"
            className="image-reveal my-2 max-h-72 max-w-full rounded-lg border border-forge-border object-contain"
          />
        )
      }
      if (part?.type === 'text') return <span key={`part-${index}`}>{renderMessage(part.text)}</span>
      return null
    })
  }

  return String(content).split(/(```[^\n]*\n[\s\S]*?```)/g).map((part, index) => {
    if (!part.startsWith('```')) return <span key={`text-${index}`}>{renderInline(part, `inline-${index}`)}</span>

    const firstNewline = part.indexOf('\n')
    const language = part.slice(3, firstNewline).trim() || 'code'
    const code = part.slice(firstNewline + 1, -3).replace(/\n$/, '')
    return (
      <CodeBlock language={language} code={code} key={`code-${index}`} />
    )
  })
}

const WELCOME_MESSAGE = "Hello! I'm VUX AI. Your intelligent coding companion. How can I help you build amazing software today?"

const SUGGESTIONS = [
  { icon: Code2, title: 'Explain code', text: 'Explain what this code does and how I can improve it:\n\n' },
  { icon: Sparkles, title: 'Plan a project', text: 'Help me plan a small web app. Start with the core features, file structure, and a step-by-step build order.' },
  { icon: ImageIcon, title: 'Create an image', text: 'Create an image of a calm, futuristic AI studio at night with cyan lighting.' },
  { icon: MessageCircle, title: 'Write a README', text: 'Write a clear README for a project called VUX AI Studio.' },
]

function readStoredMessages() {
  try {
    if (window.localStorage.getItem('vux_onboarded') !== 'true') return null
    return loadChatHistory()
  } catch {
    return null
  }
}

function readSessions() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SESSIONS_KEY) || '[]')
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((session) => session && Array.isArray(session.messages))
      .slice(0, 12)
  } catch {
    return []
  }
}

function persistSessions(sessions) {
  try {
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions.slice(0, 12)))
  } catch {
    /* storage may be unavailable; history simply will not persist */
  }
}

function chatTitle(messages) {
  const first = messages.find((message) => message.role === 'user')
  if (!first) return 'New conversation'
  const text = Array.isArray(first.content)
    ? first.content.filter((part) => part?.type === 'text').map((part) => part.text).join(' ')
    : String(first.content)
  return text.replace(/\s+/g, ' ').trim().slice(0, 46) || 'New conversation'
}

function timeAgo(value) {
  const date = new Date(value).getTime()
  if (!date) return 'Earlier'
  const diff = Math.max(0, Date.now() - date)
  const minutes = Math.round(diff / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  return `${days}d ago`
}

function MemoryMenu({ memories, onForget }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={`memory-chip ${memories.length ? 'memory-chip-active' : ''}`}
        title="What VUX AI was asked to remember"
        aria-expanded={open}
      >
        <Brain size={14} aria-hidden="true" />
        <span>{memories.length}</span>
        <span className="sr-only">remembered items</span>
      </button>
      {open && (
        <div className="memory-popover">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
            <h4 style={{ fontSize: 13, fontWeight: 600 }}>Remembered</h4>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close memory list" className="chat-input-btn" style={{ width: 26, height: 26 }}>
              <X size={14} />
            </button>
          </div>
          {memories.length ? (
            <>
              <ul style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 220, overflowY: 'auto' }}>
                {memories.map((memory) => (
                  <li key={memory.id} style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--vx-text-2)', padding: '6px 8px', borderRadius: 7, background: 'var(--vx-card-2)' }}>
                    {memory.text}
                  </li>
                ))}
              </ul>
              <button type="button" onClick={onForget} className="btn btn-outline btn-sm btn-block" style={{ marginTop: 10 }}>
                Forget everything
              </button>
            </>
          ) : (
            <p style={{ fontSize: 12, lineHeight: 1.55, color: 'var(--vx-muted)' }}>
              Nothing yet. Say “remember these words: …” and VUX AI will keep them.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function HistoryPanel({
  sessions,
  currentTitle,
  query,
  onQuery,
  onNew,
  onOpen,
  onDelete,
  active,
  hasConversation,
}) {
  const filtered = query.trim()
    ? sessions.filter((session) => session.title.toLowerCase().includes(query.trim().toLowerCase()))
    : sessions

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <div className="sb-brand" style={{ minHeight: 40, marginBottom: 14, padding: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <span className="sb-brand-mark" style={{ width: 32, height: 32, borderRadius: 9 }}>
            <img src="/vux-logo.png" alt="" />
          </span>
          <span style={{ fontSize: 14, fontWeight: 600 }}>Chat history</span>
        </div>
      </div>

      <button type="button" className="btn btn-primary" onClick={onNew} style={{ height: 40 }}>
        <Plus size={16} /> New chat
      </button>

      <div className="chat-search">
        <Search aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Search conversations"
          aria-label="Search conversations"
        />
      </div>

      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <button
          type="button"
          className={`chat-convo ${active ? 'is-active' : ''}`}
          onClick={() => onOpen('current')}
        >
          <MessageCircle aria-hidden="true" />
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{currentTitle}</span>
          <span className="chip" style={{ padding: '1px 6px', fontSize: 9, border: 0, background: 'var(--vx-cyan-soft)', color: 'var(--vx-cyan)' }}>Now</span>
        </button>

        {filtered.map((session) => (
          <div key={session.id} style={{ position: 'relative' }}>
            <button
              type="button"
              className="chat-convo"
              onClick={() => onOpen(session.id)}
              style={{ width: '100%', paddingRight: 30 }}
            >
              <Clock3 aria-hidden="true" />
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{session.title}</span>
            </button>
            <button
              type="button"
              onClick={(event) => { event.stopPropagation(); onDelete(session.id) }}
              className="chat-convo-delete"
              aria-label={`Delete conversation ${session.title}`}
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}

        {!filtered.length && (sessions.length || !hasConversation) && (
          <p style={{ padding: '14px 10px', fontSize: 11.5, lineHeight: 1.5, color: 'var(--vx-muted)' }}>
            {sessions.length ? 'No conversations match that search.' : 'Past conversations will appear here when you start a new chat.'}
          </p>
        )}
      </div>

      <div style={{ paddingTop: 10, borderTop: '1px solid var(--vx-border)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, color: 'var(--vx-muted)' }}>
        <Check size={12} style={{ color: 'var(--vx-success)' }} /> Saved on this device
      </div>
    </div>
  )
}

function messageText(content) {
  if (Array.isArray(content)) {
    return content
      .filter((part) => part?.type === 'text')
      .map((part) => part.text)
      .join('\n')
      .trim()
  }
  return String(content ?? '').trim()
}

export function Chat({ setCurrentPage: _setCurrentPage, username }) {
  const [messages, setMessages] = useState(() => readStoredMessages() || [{ role: 'assistant', content: WELCOME_MESSAGE }])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingMessage, setStreamingMessage] = useState('')
  const [attachedFileList, setAttachedFileList] = useState([])
  const [isNearBottom, setIsNearBottom] = useState(true)
  const [memories, setMemories] = useState([])
  const [sessions, setSessions] = useState(readSessions)
  const [sessionQuery, setSessionQuery] = useState('')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [copiedIndex, setCopiedIndex] = useState(-1)
  const [thinkingSeconds, setThinkingSeconds] = useState(0)

  const recognitionRef = useRef(null)
  const fileInputRef = useRef(null)
  const scrollRef = useRef(null)
  const composerRef = useRef(null)
  const stickToBottomRef = useRef(true)

  // ---------------------------------------------------------------- memory

  const loadMemories = useCallback(async () => {
    try {
      const response = await fetch(apiUrl('/api/memory'))
      if (!response.ok) return
      const data = await response.json().catch(() => ({}))
      setMemories(Array.isArray(data.memories) ? data.memories : [])
    } catch {
      setMemories([])
    }
  }, [])

  useEffect(() => {
    loadMemories()
  }, [loadMemories])

  useEffect(() => {
    try {
      if (window.localStorage.getItem('vux_onboarded') === 'true') saveChatHistory(messages)
      else clearChatHistory()
    } catch {
      /* storage unavailable; the session simply will not persist */
    }
  }, [messages])

  useEffect(() => {
    persistSessions(sessions)
  }, [sessions])

  const forgetMemories = async () => {
    try {
      await fetch(apiUrl('/api/memory'), { method: 'DELETE' })
    } catch {
      /* the list is refreshed below either way */
    }
    loadMemories()
  }

  // --------------------------------------------------------------- scroll

  const handleScroll = () => {
    const element = scrollRef.current
    if (!element) return
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight
    stickToBottomRef.current = distance <= 80
    setIsNearBottom(distance <= 80)
  }

  const scrollToLatest = (behavior = 'smooth') => {
    const element = scrollRef.current
    if (!element) return
    stickToBottomRef.current = true
    setIsNearBottom(true)
    element.scrollTo({ top: element.scrollHeight, behavior })
  }

  useEffect(() => {
    const element = scrollRef.current
    if (!element || !stickToBottomRef.current) return
    element.scrollTop = element.scrollHeight
  }, [messages, streamingMessage, isTyping, isStreaming])

  useEffect(() => {
    const textarea = composerRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 168)}px`
  }, [input])

  useEffect(() => {
    if (!isTyping) {
      setThinkingSeconds(0)
      return undefined
    }
    const timer = window.setInterval(() => setThinkingSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [isTyping])

  useEffect(() => {
    if (copiedIndex < 0) return undefined
    const timer = window.setTimeout(() => setCopiedIndex(-1), 1600)
    return () => window.clearTimeout(timer)
  }, [copiedIndex])

  // -------------------------------------------------------------- sessions

  const archiveCurrent = (list = sessions) => {
    if (!messages.some((message) => message.role === 'user')) return list
    const entry = {
      id: `s-${Date.now()}`,
      title: chatTitle(messages),
      messages,
      updatedAt: new Date().toISOString(),
    }
    return [entry, ...list].slice(0, 12)
  }

  const openSession = (id) => {
    setHistoryOpen(false)
    if (id === 'current') return
    const session = sessions.find((item) => item.id === id)
    if (!session) return
    const next = archiveCurrent(sessions).filter((item) => item.id !== id)
    setSessions(next)
    setMessages(session.messages)
    setStreamingMessage('')
    setIsStreaming(false)
    setIsTyping(false)
    setInput('')
    setAttachedFileList([])
    stickToBottomRef.current = true
    requestAnimationFrame(() => scrollToLatest('auto'))
  }

  const deleteSession = (id) => {
    setSessions((prev) => prev.filter((session) => session.id !== id))
  }

  // -------------------------------------------------------------- sending

  const streamReply = (text) => new Promise((resolve) => {
    const total = text.length
    if (!total) {
      setMessages((prev) => [...prev, { role: 'assistant', content: text }])
      setIsStreaming(false)
      resolve()
      return
    }

    const frames = Math.min(140, Math.max(24, Math.round(total / 4)))
    const step = Math.max(1, Math.ceil(total / frames))
    let cursor = 0

    const reveal = () => {
      cursor = Math.min(total, cursor + step)
      setStreamingMessage(text.slice(0, cursor))
      if (cursor < total) {
        requestAnimationFrame(reveal)
        return
      }
      setMessages((prev) => [...prev, { role: 'assistant', content: text }])
      setStreamingMessage('')
      setIsStreaming(false)
      resolve()
    }

    requestAnimationFrame(reveal)
  })

  const handleSend = async (options) => {
    const overrideText = typeof options === 'string'
      ? options
      : (options && typeof options === 'object' && typeof options.text === 'string' ? options.text : null)
    const baseMessages = options && typeof options === 'object' && Array.isArray(options.baseMessages)
      ? options.baseMessages
      : messages
    const userText = (overrideText ?? input).trim()
    if ((!userText && attachedFileList.length === 0) || isTyping || isStreaming) return

    setIsTyping(true)
    setIsStreaming(false)
    setStreamingMessage('')
    stickToBottomRef.current = true

    try {
      // Chat commands: /dailynews [topic] pulls the latest headlines from the
      // free news providers and answers right inside the thread.
      const newsCommand = userText.match(/^\/dailynews(?:\s+(.*))?$/i) || userText.match(/^\/news(?:\s+(.*))?$/i)
      if (newsCommand) {
        const topic = (newsCommand[1] || '').trim() || 'latest news'
        const newsResponse = await fetch(apiUrl(`/api/news?topic=${encodeURIComponent(topic)}`))
        const newsData = await newsResponse.json().catch(() => ({}))
        const headlines = Array.isArray(newsData.news) ? newsData.news : []
        const reply = headlines.length
          ? `Here are the latest headlines for ${topic}:\n\n${headlines.map((headline, index) => `${index + 1}. ${headline.title} — ${headline.source}\n${headline.url}`).join('\n\n')}`
          : 'Sorry, I could not fetch the latest news right now. Please try again in a moment.'
        setMessages((prev) => [...prev, { role: 'user', content: userText }, { role: 'assistant', content: reply }])
        setInput('')
        setIsTyping(false)
        setIsStreaming(true)
        await streamReply(reply)
        loadMemories()
        return
      }

      const imageParts = await Promise.all(attachedFileList
        .filter((file) => file.type.startsWith('image/'))
        .map((file) => new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve({ type: 'image_url', image_url: { url: reader.result } })
          reader.onerror = () => reject(new Error(`Could not read ${file.name}.`))
          reader.readAsDataURL(file)
        })))
      const messageContent = imageParts.length
        ? [...(userText ? [{ type: 'text', text: userText }] : [{ type: 'text', text: 'Describe the attached image.' }]), ...imageParts]
        : userText
      const nextMessages = [...baseMessages, { role: 'user', content: messageContent }]
      setMessages(nextMessages)
      setInput('')
      setAttachedFileList([])

      const response = await fetch(apiUrl('/api/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((message) => ({
            role: message.role,
            content: message.content,
          })),
        }),
      })

      const data = await response.json()
      const replyText = response.ok ? (data.text || 'No response received.') : (data.error || 'Chat request failed.')

      setIsTyping(false)
      setIsStreaming(true)
      const remoteImages = Array.isArray(data.images) ? data.images : []
      const assistantContent = [
        { type: 'text', text: replyText },
        ...remoteImages.map((image) => ({ type: 'image_url', image_url: { url: image.url } })),
      ]
      if (remoteImages.length) {
        // Answers that carry text plus internet images (news, links, online
        // sources) show those online images next to the text instead of
        // triggering a fresh image generation.
        setMessages((prev) => [...prev, { role: 'assistant', content: assistantContent }])
        setIsStreaming(false)
      } else if (data.image) {
        // The chat image tool answered with a generated / edited image.
        setMessages((prev) => [...prev, {
          role: 'assistant',
          content: [
            { type: 'text', text: replyText },
            { type: 'image_url', image_url: { url: data.image } },
          ],
        }])
        setIsStreaming(false)
      } else {
        await streamReply(replyText)
      }
      loadMemories()
    } catch (error) {
      console.error('Chat request failed:', error)
      setMessages((prev) => [...prev, { role: 'assistant', content: 'The assistant service could not be reached. Check your connection and try again.' }])
      setStreamingMessage('')
      setIsStreaming(false)
    } finally {
      setIsTyping(false)
    }
  }

  const copyMessage = async (message) => {
    const text = messageText(message.content)
    if (!text) return
    const markCopied = () => setCopiedIndex(messages.indexOf(message))
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        markCopied()
        return
      }
      throw new Error('Clipboard API unavailable')
    } catch {
      // Older browsers and non-secure origins: fall back to a temporary field.
      try {
        const field = document.createElement('textarea')
        field.value = text
        field.setAttribute('readonly', '')
        field.style.position = 'fixed'
        field.style.top = '-1000px'
        field.style.opacity = '0'
        document.body.appendChild(field)
        field.select()
        document.execCommand('copy')
        field.remove()
        markCopied()
      } catch {
        /* Copying is a convenience; the text stays selectable either way. */
      }
    }
  }

  const regenerateReply = (index) => {
    if (busy) return
    let userIndex = -1
    for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
      if (messages[cursor].role === 'user') {
        userIndex = cursor
        break
      }
    }
    if (userIndex < 0) return
    const prompt = messageText(messages[userIndex].content)
    if (!prompt) return
    const baseMessages = messages.slice(0, userIndex)
    setMessages(baseMessages)
    setInput(prompt)
    handleSend({ text: prompt, baseMessages })
  }

  const startNewChat = () => {
    setSessions(archiveCurrent())
    clearChatHistory()
    setMessages([{ role: 'assistant', content: WELCOME_MESSAGE }])
    setStreamingMessage('')
    setIsStreaming(false)
    setIsTyping(false)
    setInput('')
    setAttachedFileList([])
    setSessionQuery('')
    setHistoryOpen(false)
    stickToBottomRef.current = true
    requestAnimationFrame(() => scrollToLatest('auto'))
  }

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files || []).filter((file) => file.type.startsWith('image/'))
    const oversized = files.find((file) => file.size > 6 * 1024 * 1024)
    if (oversized) {
      e.target.value = ''
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Images must be smaller than 6 MB to attach.' }])
      return
    }
    setAttachedFileList((prev) => [...prev, ...files])
    e.target.value = ''
  }

  const removeFile = (index) => {
    setAttachedFileList((prev) => prev.filter((_, i) => i !== index))
  }

  const startVoice = () => {
    if (!SpeechRecognition) {
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Voice input is not available in this browser. Chrome and Edge support it.' }])
      return
    }
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }
    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'en-US'
    recognition.onstart = () => setIsListening(true)
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0].transcript).join('')
      setInput(transcript)
    }
    recognition.onend = () => setIsListening(false)
    recognition.onerror = (event) => {
      setIsListening(false)
      console.error('STT error:', event.error)
    }
    recognitionRef.current = recognition
    recognition.start()
  }

  const currentTitle = chatTitle(messages)
  const hasConversation = messages.some((message) => message.role === 'user')
  const busy = isTyping || isStreaming

  const historyProps = {
    sessions,
    currentTitle,
    query: sessionQuery,
    onQuery: setSessionQuery,
    onNew: startNewChat,
    onOpen: openSession,
    onDelete: deleteSession,
    active: true,
    hasConversation,
  }

  return (
    <div className="chat-shell">
      <aside className="chat-history" aria-label="Chat history">
        <HistoryPanel {...historyProps} />
      </aside>

      <div className="chat-main">
        <div className="chat-toolbar">
          <div className="chat-toolbar-left">
            <button
              type="button"
              className="tb-icon chat-history-toggle"
              onClick={() => setHistoryOpen(true)}
              aria-label="Open chat history"
            >
              <Clock3 size={17} />
            </button>
            <div style={{ minWidth: 0 }}>
              <h1>{hasConversation ? currentTitle : 'New conversation'}</h1>
              <p><span className="chip-dot" style={{ display: 'inline-block', marginRight: 6 }} />VUX AI online · answers in your language</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MemoryMenu memories={memories} onForget={forgetMemories} />
            <button type="button" className="btn btn-outline btn-sm" onClick={startNewChat}>
              <Plus size={14} /> <span className="chat-new-label">New chat</span>
            </button>
          </div>
        </div>

        <div className="chat-scroll" role="log" aria-live={busy ? 'off' : 'polite'} aria-relevant="additions">
          <div className="chat-thread">
            {messages.map((message, index) => {
              const hasPromptBefore = messages.slice(0, index).some((item) => item.role === 'user')
              return (
              <div key={index} className={`msg-row ${message.role === 'user' ? 'is-user' : ''} chat-bubble-enter`}>
                {message.role !== 'user' && (
                  <span className="msg-avatar" aria-hidden="true"><Sparkles size={14} /></span>
                )}
                <div className="msg-body">
                  {message.role !== 'user' && <div className="msg-name">VUX AI</div>}
                  <div className="msg-text">{renderMessage(message.content)}</div>
                  {message.role !== 'user' && hasPromptBefore && messageText(message.content) && (
                    <div className="msg-actions">
                      <button
                        type="button"
                        className="msg-action"
                        onClick={() => copyMessage(message)}
                        aria-label="Copy this answer"
                      >
                        {copiedIndex === index ? <Check size={12} /> : <Copy size={12} />}
                        {copiedIndex === index ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        className="msg-action"
                        onClick={() => regenerateReply(index)}
                        disabled={busy}
                        aria-label="Regenerate this answer"
                      >
                        <RotateCcw size={12} />
                        Regenerate
                      </button>
                    </div>
                  )}
                </div>
              </div>
              )
            })}

            {!hasConversation && (
              <div className="chat-suggestions stagger">
                {SUGGESTIONS.map((suggestion) => {
                  const Icon = suggestion.icon
                  return (
                    <button
                      key={suggestion.title}
                      type="button"
                      className="chat-suggestion"
                      onClick={() => {
                        setInput(suggestion.text)
                        composerRef.current?.focus()
                      }}
                    >
                      <span className="chat-suggestion-icon"><Icon size={17} /></span>
                      <span>
                        <span className="chat-suggestion-title">{suggestion.title}</span>
                        <span className="chat-suggestion-desc">{suggestion.text.replace(/\n+/g, ' ').slice(0, 64)}…</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            {isStreaming && streamingMessage && (
              <div className="msg-row chat-bubble-enter">
                <span className="msg-avatar" aria-hidden="true"><Sparkles size={14} /></span>
                <div className="msg-body">
                  <div className="msg-name">VUX AI</div>
                  <div className="msg-text">
                    {renderMessage(streamingMessage)}
                    <span className="typing-cursor" />
                  </div>
                </div>
              </div>
            )}

            {isTyping && !isStreaming && (
              <div className="msg-row chat-bubble-enter">
                <span className="msg-avatar" aria-hidden="true"><Sparkles size={14} /></span>
                <div className="msg-body">
                  <div className="msg-name">VUX AI</div>
                  <div className="chat-typing" role="status" aria-label="VUX AI is thinking">
                    <i /><i /><i />
                    <span style={{ marginLeft: 6, fontSize: 11.5, color: 'var(--vx-muted)' }}>
                      {thinkingSeconds > 0 ? `Thinking · ${thinkingSeconds}s` : 'Thinking…'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {!isNearBottom && (
          <div style={{ position: 'relative', height: 0 }}>
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 10, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
              <button
                type="button"
                onClick={() => scrollToLatest('smooth')}
                className="jump-to-latest"
                aria-label="Jump to the latest message"
                style={{ pointerEvents: 'auto' }}
              >
                <ArrowUp size={13} style={{ transform: 'rotate(180deg)' }} />
                <span>Latest</span>
              </button>
            </div>
          </div>
        )}

        <div className="chat-composer-wrap">
          <div className="chat-composer">
            {attachedFileList.length > 0 && (
              <div className="chat-attachments">
                {attachedFileList.map((file, index) => (
                  <span key={index} className="chat-attachment">
                    <ImageIcon size={13} aria-hidden="true" />
                    {file.name}
                    <button type="button" onClick={() => removeFile(index)} aria-label={`Remove ${file.name}`} style={{ display: 'grid', placeItems: 'center', background: 'none', border: 0, color: 'inherit', cursor: 'pointer' }}>
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="chat-input-shell">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="chat-input-btn"
                title="Attach an image"
                aria-label="Attach an image"
              >
                <Paperclip />
              </button>

              <textarea
                ref={composerRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    handleSend()
                  }
                }}
                placeholder="Ask anything…"
                rows={1}
                aria-label="Message VUX AI"
              />

              <button
                type="button"
                onClick={startVoice}
                className={`chat-input-btn ${isListening ? 'is-listening' : ''}`}
                title={isListening ? 'Stop listening' : 'Voice input'}
                aria-label={isListening ? 'Stop listening' : 'Start voice input'}
              >
                {isListening ? <Square /> : <Mic />}
              </button>

              <button
                type="button"
                onClick={handleSend}
                disabled={busy || (!input.trim() && attachedFileList.length === 0)}
                className="chat-input-btn chat-send"
                aria-label="Send message"
              >
                <ArrowUp />
              </button>
            </div>

            <p className="chat-hint">
              Enter to send · Shift + Enter for a new line · VUX AI can make mistakes, so check important details.
            </p>
          </div>
        </div>
      </div>

      {historyOpen && (
        <div className="chat-drawer-overlay" onClick={() => setHistoryOpen(false)}>
          <aside className="chat-drawer" onClick={(event) => event.stopPropagation()} aria-label="Chat history">
            <button
              type="button"
              className="chat-drawer-close"
              onClick={() => setHistoryOpen(false)}
              aria-label="Close chat history"
            >
              <X size={18} />
            </button>
            <HistoryPanel {...historyProps} />
          </aside>
        </div>
      )}
    </div>
  )
}
