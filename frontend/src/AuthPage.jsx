import { useState } from 'react'
import { ArrowLeft, Compass } from 'lucide-react'

export default function AuthPage({ onLoginSuccess }) {
  // mode: 'login' | 'register' | 'verify' | 'forgot' | 'reset'
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function switchMode(nextMode) {
    setMode(nextMode)
    setError('')
    setMessage('')
  }

  async function postJson(url, payload) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    const text = await response.text()
    let data = {}
    try {
      data = text ? JSON.parse(text) : {}
    } catch {
      if (!response.ok) {
        throw new Error('Server is starting up. Please try again in a few seconds.')
      }
    }

    if (!response.ok) {
      throw new Error(data.error || 'Request failed')
    }
    return data
  }

  async function handleLoginOrRegister(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    const cleanEmail = email.trim()

    try {
      if (mode === 'login') {
        const data = await postJson('/api/auth/login', { email: cleanEmail, password })
        if (data.token) {
          await onLoginSuccess(data.token)
        }
      } else {
        const data = await postJson('/api/auth/register', {
          name: name.trim(),
          email: cleanEmail,
          password,
        })
        setEmail(cleanEmail)
        setPassword('')
        setOtp('')
        setMessage(data.message || 'Verification code sent to your email.')
        setMode('verify')
      }
    } catch (err) {
      setError(err.message || 'Could not reach server. Please retry.')
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const data = await postJson('/api/auth/verify-otp', {
        email: email.trim(),
        otp: otp.trim(),
      })
      setOtp('')
      setMessage(data.message || 'Email verified. You can sign in now.')
      setMode('login')
    } catch (err) {
      setError(err.message || 'Invalid verification code')
    } finally {
      setLoading(false)
    }
  }

  async function handleSendResetOtp(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    const cleanEmail = email.trim()

    try {
      const data = await postJson('/api/auth/forgot-password', { email: cleanEmail })
      setEmail(cleanEmail)
      setOtp('')
      setNewPassword('')
      setMessage(data.message || 'Reset code sent to your email.')
      setMode('reset')
    } catch (err) {
      setError(err.message || 'Could not send reset code')
    } finally {
      setLoading(false)
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const data = await postJson('/api/auth/reset-password', {
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      })
      setOtp('')
      setNewPassword('')
      setPassword('')
      setMessage(data.message || 'Password updated. Sign in with your new password.')
      setMode('login')
    } catch (err) {
      setError(err.message || 'Could not reset password')
    } finally {
      setLoading(false)
    }
  }

  const subtitles = {
    login: 'Sign in to continue to your workspace.',
    register: 'Create a free workspace to track your prep.',
    verify: 'Confirm your email address to activate access.',
    forgot: 'We will email a 6-digit reset code.',
    reset: 'Enter the code from your inbox and a new password.',
  }

  return (
    <main className="auth-page auth-split">
      <aside className="auth-brand-panel">
        <div className="auth-brand-top">
          <span className="auth-logo-pill">
            <Compass size={14} strokeWidth={2.2} />
            AI CareerPilot
          </span>
        </div>

        <div>
          <h1>Built for placement season.</h1>
          <p style={{ color: '#a3a3a3', fontSize: '15px', lineHeight: 1.6, maxWidth: '380px' }}>
            Roadmaps, resume reviews, mock interviews, and job tracking in one workspace.
          </p>
        </div>

        <p className="auth-brand-footer">Plan. Prepare. Achieve.</p>
      </aside>

      <div className="auth-form-panel">
        <section className="auth-card">
          <h1>AI CareerPilot</h1>
          <p className="subtitle">{subtitles[mode]}</p>

          {(mode === 'login' || mode === 'register') && (
            <>
              <div className="auth-tabs">
                <button
                  type="button"
                  className={mode === 'login' ? 'active' : ''}
                  onClick={() => switchMode('login')}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  className={mode === 'register' ? 'active' : ''}
                  onClick={() => switchMode('register')}
                >
                  Create account
                </button>
              </div>

              <form onSubmit={handleLoginOrRegister}>
                {mode === 'register' && (
                  <label>
                    Full name
                    <input
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Ratan Ashish"
                      autoComplete="name"
                      required
                    />
                  </label>
                )}

                <label>
                  Email
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@gmail.com"
                    autoComplete="email"
                    required
                  />
                  {mode === 'register' && (
                    <span style={{ fontSize: '11.5px', color: '#737373', fontWeight: 400 }}>
                      Use Gmail, Outlook, Yahoo, iCloud, or your college email.
                    </span>
                  )}
                </label>

                <label>
                  Password
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Minimum 8 characters"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    minLength={8}
                    maxLength={72}
                    required
                  />
                </label>

                {mode === 'login' && (
                  <div style={{ textAlign: 'right', marginTop: '-6px' }}>
                    <button
                      type="button"
                      className="text-link-btn"
                      onClick={() => switchMode('forgot')}
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                <button className="submit-button" type="submit" disabled={loading}>
                  {loading
                    ? 'Please wait…'
                    : mode === 'login'
                      ? 'Continue'
                      : 'Send verification code'}
                </button>
              </form>
            </>
          )}

          {mode === 'verify' && (
            <form onSubmit={handleVerifyOtp}>
              <p className="subtitle" style={{ margin: '0 0 4px' }}>
                Code sent to <strong>{email}</strong>
              </p>

              <label>
                6-digit code
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  required
                />
              </label>

              <button className="submit-button" type="submit" disabled={loading}>
                {loading ? 'Verifying…' : 'Verify email'}
              </button>

              <button
                type="button"
                className="secondary-btn"
                onClick={() => switchMode('register')}
              >
                <ArrowLeft size={14} />
                <span>Back to create account</span>
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleSendResetOtp}>
              <label>
                Registered email
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@gmail.com"
                  autoComplete="email"
                  required
                />
              </label>

              <button className="submit-button" type="submit" disabled={loading}>
                {loading ? 'Sending code…' : 'Send reset code'}
              </button>

              <button
                type="button"
                className="secondary-btn"
                onClick={() => switchMode('login')}
              >
                <ArrowLeft size={14} />
                <span>Back to sign in</span>
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleResetPassword}>
              <p className="subtitle" style={{ margin: '0 0 4px' }}>
                Code sent to <strong>{email}</strong>
              </p>

              <label>
                6-digit code
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  required
                />
              </label>

              <label>
                New password
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                />
              </label>

              <button className="submit-button" type="submit" disabled={loading}>
                {loading ? 'Updating…' : 'Update password'}
              </button>

              <button
                type="button"
                className="secondary-btn"
                onClick={() => switchMode('login')}
              >
                <ArrowLeft size={14} />
                <span>Back to sign in</span>
              </button>
            </form>
          )}

          {message && <p className="success-message">{message}</p>}
          {error && <p className="error-message">{error}</p>}
        </section>
      </div>
    </main>
  )
}