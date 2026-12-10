import React, { useMemo, useState } from "react"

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
      <div className="auth-container">
        <div className="auth-header">
          <div
            className="logo-animated"
            style={{ width: "64px", height: "64px", margin: "0 auto 16px" }}
          >
            <img
              src="/vux-logo.png"
              alt="VUX AI"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center center",
                borderRadius: "12px",
              }}
            />
          </div>
          <h1>VUX AI Studio</h1>
          <p>Your workspace for chat, code, images, and 3D.</p>
        </div>

        <div className="auth-form">
          <div className="auth-preview-badge">Preview access · username only</div>
          <h2>{existing ? `Welcome back, ${existing}` : "Pick a username"}</h2>
          <p className="auth-hint">
            No email or password needed during the preview. Your name appears in
            the workspace and stays on this device.
          </p>

          <form onSubmit={handleSubmit}>
            <label className="auth-label" htmlFor="preview-username">
              Username
            </label>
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

            {error && <p className="auth-error">{error}</p>}

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading ? "Opening your studio…" : existing ? "Continue to studio" : "Enter studio"}
            </button>
          </form>

          <p className="auth-note">
            Email, Google, and GitHub sign-in return at the end of the preview.
            Until then every workspace is open to you.
          </p>
        </div>
      </div>
    </div>
  )
}
