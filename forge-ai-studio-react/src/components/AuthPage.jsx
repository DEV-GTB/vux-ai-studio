import React, { useMemo, useState } from "react"
import { ArrowRight, Box, Image as ImageIcon, MessageCircle, Sparkles } from "lucide-react"

// Temporary preview sign-in.
//
// For the one-week demo the studio opens with a username only: no email, no
// password, no third-party redirect. The session is stored on this device so a
// reload keeps you signed in. When the preview ends this component is replaced
// by the Supabase flow again; nothing else in the app depends on the provider.
const USERNAME_KEY = "vux_username"
const SESSION_KEY = "vux_onboarded"

function cleanUsername(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24)
}

const FEATURES = [
  { icon: MessageCircle, title: "Chat and code", desc: "Ask, plan, and ship with one assistant." },
  { icon: ImageIcon, title: "Image generation", desc: "Watermark-free visuals from a prompt." },
  { icon: Box, title: "3D objects", desc: "Turn text or an image into a model." },
]

export default function AuthPage({ onSuccess }) {
  const existing = useMemo(() => {
    try {
      return cleanUsername(localStorage.getItem(USERNAME_KEY) || "")
    } catch {
      return ""
    }
  }, [])
  const [username, setUsername] = useState(existing)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = (event) => {
    event.preventDefault()
    const value = cleanUsername(username)
    if (value.length < 2) {
      setError("Please use at least 2 characters for your username.")
      return
    }

    setLoading(true)
    setError("")
    try {
      localStorage.setItem(USERNAME_KEY, value)
      localStorage.setItem("vux_vibe", localStorage.getItem("vux_vibe") || "Fast launch")
      localStorage.setItem("vux_auth_mode", "local")
      localStorage.setItem("vux_local_session", "1")
      localStorage.setItem("vux_local_since", new Date().toISOString())
      localStorage.setItem(SESSION_KEY, "true")
    } catch {
      setError("Your browser blocked local storage. Allow site data and try again.")
      setLoading(false)
      return
    }

    if (typeof onSuccess === "function") {
      onSuccess(value)
    } else {
      window.location.assign("/home")
    }
  }

  return (
    <div className="auth-page">
      <main className="auth-card">
        <section className="auth-brand" aria-label="About VUX AI">
          <div className="auth-brand-top">
            <span className="auth-brand-logo">
              <img src="/vux-logo.png" alt="" />
            </span>
            <div>
              <div className="auth-brand-name">VUX AI</div>
              <div className="auth-brand-sub">AI Studio</div>
            </div>
          </div>

          <div>
            <span className="auth-brand-eyebrow"><Sparkles size={12} /> Preview workspace</span>
            <h1>One workspace for<br />every idea.</h1>
            <p>Chat, code, images, and 3D — together in a focused studio built for fast work.</p>
          </div>

          <ul className="auth-features">
            {FEATURES.map((feature) => {
              const Icon = feature.icon
              return (
                <li key={feature.title}>
                  <span className="auth-feature-icon"><Icon size={16} /></span>
                  <span>
                    <strong>{feature.title}</strong>
                    <span>{feature.desc}</span>
                  </span>
                </li>
              )
            })}
          </ul>

          <div className="auth-brand-foot">Username access · no password during the preview</div>
        </section>

        <section className="auth-form-panel">
          <span className="auth-preview-badge">Preview access · username only</span>
          <h2>{existing ? `Welcome back, ${existing}` : "Pick a username"}</h2>
          <p className="auth-hint">
            No email or password needed during the preview. Your name appears in the workspace and stays on this device.
          </p>

          <form onSubmit={handleSubmit}>
            <label className="auth-label" htmlFor="preview-username">Username</label>
            <div className="auth-input-row">
              <span className="auth-avatar" aria-hidden="true">
                {(cleanUsername(username)[0] || "V").toUpperCase()}
              </span>
              <input
                id="preview-username"
                type="text"
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value)
                  if (error) setError("")
                }}
                placeholder="e.g. Thariq"
                autoComplete="nickname"
                autoCapitalize="words"
                spellCheck="false"
                maxLength={24}
                required
                autoFocus
              />
            </div>

            {error && <p className="auth-error" role="alert">{error}</p>}

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading ? "Opening your studio…" : existing ? "Continue to studio" : "Enter studio"}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="auth-note">
            Email and third-party sign-in return at the end of the preview. Until then every workspace is open to you.
          </p>
        </section>
      </main>
    </div>
  )
}
