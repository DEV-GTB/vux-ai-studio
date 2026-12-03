import React, { useState } from "react"

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || "https://yzesegutwydukjcraeud.supabase.co"
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_U9kpf0EiL-eFxY3zZeYmnA_c7fhVdwV"

// Always redirect back to the domain the user is actually on.
// Works on localhost, preview deployments, and the production URL without edits.
const getRedirectUrl = (path) => `${window.location.origin}${path}`

export default function AuthPage() {
  const [mode, setMode] = useState("signin")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")

  const saveSession = (data) => {
    if (!data?.access_token) return false
    localStorage.setItem("vux_supabase_token", data.access_token)
    if (data.refresh_token) {
      localStorage.setItem("vux_supabase_refresh", data.refresh_token)
    }
    const expiresIn = Number(data.expires_in) || 3600
    localStorage.setItem(
      "vux_supabase_expires_at",
      String(Date.now() + expiresIn * 1000)
    )
    if (data.user?.email) localStorage.setItem("vux_email", data.user.email)
    localStorage.setItem("vux_onboarded", "true")
    return true
  }

  const handleEmailAuth = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setNotice("")
    try {
      const endpoint =
        mode === "signin"
          ? `${SUPABASE_URL}/auth/v1/token?grant_type=password`
          : `${SUPABASE_URL}/auth/v1/signup?redirect_to=${encodeURIComponent(
              getRedirectUrl("/auth")
            )}`
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(
          data.error_description ||
            data.msg ||
            data.error ||
            data.message ||
            "Authentication failed"
        )
      }
      if (saveSession(data)) {
        window.location.href = "/"
      } else {
        setNotice("Check your email to confirm your account, then sign in.")
      }
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleOAuth = (provider) => {
    const redirectTo = encodeURIComponent(getRedirectUrl("/auth/callback"))
    window.location.href =
      `${SUPABASE_URL}/auth/v1/authorize?provider=${provider}` +
      `&redirect_to=${redirectTo}`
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
          <p>Sign in to continue</p>
        </div>

        <div className="auth-tabs">
          <button
            className={mode === "signin" ? "auth-tab active" : "auth-tab"}
            onClick={() => {
              setMode("signin")
              setError("")
              setNotice("")
            }}
          >
            Sign In
          </button>
          <button
            className={mode === "signup" ? "auth-tab active" : "auth-tab"}
            onClick={() => {
              setMode("signup")
              setError("")
              setNotice("")
            }}
          >
            Sign Up
          </button>
        </div>

        <div className="auth-form">
          <form onSubmit={handleEmailAuth}>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              style={{
                width: "100%",
                padding: "12px",
                marginBottom: "12px",
                borderRadius: "8px",
                border: "1px solid #ddd",
                boxSizing: "border-box",
              }}
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete={
                mode === "signin" ? "current-password" : "new-password"
              }
              style={{
                width: "100%",
                padding: "12px",
                marginBottom: "12px",
                borderRadius: "8px",
                border: "1px solid #ddd",
                boxSizing: "border-box",
              }}
            />
            {error && (
              <p style={{ color: "#FB7185", fontSize: "14px", marginBottom: "12px" }}>
                {error}
              </p>
            )}
            {notice && (
              <p style={{ color: "#2DD4BF", fontSize: "14px", marginBottom: "12px" }}>
                {notice}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: "12px",
                background: "#4CD7F6",
                color: "#04121B",
                border: "none",
                borderRadius: "8px",
                cursor: loading ? "wait" : "pointer",
                fontWeight: "bold",
              }}
            >
              {loading ? "Please wait..." : mode === "signin" ? "Sign In" : "Sign Up"}
            </button>
          </form>
        </div>

        <div className="auth-social">
          <div className="social-provider google" onClick={() => handleOAuth("google")}>
            <span>G</span>
            <span>Google</span>
          </div>
          <div className="social-provider github" onClick={() => handleOAuth("github")}>
            <span>GH</span>
            <span>GitHub</span>
          </div>
        </div>
      </div>
    </div>
  )
}
