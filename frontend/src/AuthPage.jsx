import { useState } from 'react'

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
    const data = text ? JSON.parse(text) : {}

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

    try {
      if (mode === 'login') {
        const data = await postJson('/api/auth/login', { email, password })
        if (data.token) {
          await onLoginSuccess(data.token)
        }
      } else {
        const data = await postJson('/api/auth/register', { name, email, password })
        setPassword('')
        setOtp('')
        setMessage(data.message || 'OTP sent to your email. Please enter it below.')
        setMode('verify')
      }
    } catch (err) {
      setError(err.message || 'Could not connect to backend')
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
      const data = await postJson('/api/auth/verify-otp', { email, otp })
      setOtp('')
      setMessage(data.message || 'Email verified! You can now log in.')
      setMode('login')
    } catch (err) {
      setError(err.message || 'Invalid OTP')
    } finally {
      setLoading(false)
    }
  }

  async function handleSendResetOtp(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const data = await postJson('/api/auth/forgot-password', { email })
      setOtp('')
      setNewPassword('')
      setMessage(data.message || 'Password reset OTP sent to your email.')
      setMode('reset')
    } catch (err) {
      setError(err.message || 'Could not send reset OTP')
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
        email,
        otp,
        newPassword,
      })
      setOtp('')
      setNewPassword('')
      setPassword('')
      setMessage(data.message || 'Password reset successful! Please log in.')
      setMode('login')
    } catch (err) {
      setError(err.message || 'Could not reset password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page auth-split">
      <aside className="auth-brand-panel">
        <div className="auth-brand-top">
          <span className="auth-logo-pill">🚀 AI CareerPilot</span>
          <h1>Crack your dream placement with AI.</h1>
          <p>
            One workspace for personalized roadmaps, ATS resume reviews,
            live voice mock interviews, and real-time job tracking.
          </p>
        </div>

        <div className="auth-highlights">
          <div className="auth-highlight-item">
            <span>🧭</span>
            <div>
              <strong>AI Career Roadmaps</strong>
              <p>Step-by-step plans tailored to your skills &amp; target role</p>
            </div>
          </div>

          <div className="auth-highlight-item">
            <span>📄</span>
            <div>
              <strong>ATS Resume Analyzer</strong>
              <p>Instant score, missing keywords &amp; bullet-point rewrites</p>
            </div>
          </div>

          <div className="auth-highlight-item">
            <span>🎥</span>
            <div>
              <strong>Live Voice Mock Interviews</strong>
              <p>Real-time AI follow-up questions, filler-word tracking &amp; scorecards</p>
            </div>
          </div>

          <div className="auth-highlight-item">
            <span>💼</span>
            <div>
              <strong>Live Regional Job Search</strong>
              <p>Explore active openings in India &amp; worldwide with status tracking</p>
            </div>
          </div>
        </div>

        <p className="auth-brand-footer">Plan. Prepare. Achieve.</p>
      </aside>

      <div className="auth-form-panel">
        <section className="auth-card">
        <h1>AI CareerPilot</h1>
        <p className="subtitle">Your journey to career success starts here.</p>

        {(mode === 'login' || mode === 'register') && (
          <>
            <div className="auth-tabs">
              <button
                type="button"
                className={mode === 'login' ? 'active' : ''}
                onClick={() => switchMode('login')}
              >
                Login
              </button>
              <button
                type="button"
                className={mode === 'register' ? 'active' : ''}
                onClick={() => switchMode('register')}
              >
                Register
              </button>
            </div>

            <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>

            <form onSubmit={handleLoginOrRegister}>
              {mode === 'register' && (
                <label>
                  Full name
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Enter your name"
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
                  placeholder="you@example.com"
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  minLength={8}
                  maxLength={72}
                  required
                />
              </label>

              {mode === 'login' && (
                <div style={{ textAlign: 'right', marginTop: '-8px' }}>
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
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Login'
                    : 'Create account & Send OTP'}
              </button>
            </form>
          </>
        )}

        {mode === 'verify' && (
          <>
            <h2>Verify your email</h2>
            <p className="subtitle" style={{ marginTop: 0, marginBottom: '18px' }}>
              Enter the 6-digit OTP sent to <strong>{email}</strong>
            </p>

            <form onSubmit={handleVerifyOtp}>
              <label>
                6-Digit OTP
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(event) => setOtp(event.target.value)}
                  placeholder="Enter 6-digit code"
                  required
                />
              </label>

              <button className="submit-button" type="submit" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify Email'}
              </button>

              <button
                type="button"
                className="secondary-btn"
                onClick={() => switchMode('register')}
              >
                ← Back to Register
              </button>
            </form>
          </>
        )}

        {mode === 'forgot' && (
          <>
            <h2>Forgot password</h2>
            <p className="subtitle" style={{ marginTop: 0, marginBottom: '18px' }}>
              Enter your registered email to receive a 6-digit reset OTP.
            </p>

            <form onSubmit={handleSendResetOtp}>
              <label>
                Registered Email
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </label>

              <button className="submit-button" type="submit" disabled={loading}>
                {loading ? 'Sending OTP...' : 'Send Reset OTP'}
              </button>

              <button
                type="button"
                className="secondary-btn"
                onClick={() => switchMode('login')}
              >
                ← Back to Login
              </button>
            </form>
          </>
        )}

        {mode === 'reset' && (
          <>
            <h2>Set new password</h2>
            <p className="subtitle" style={{ marginTop: 0, marginBottom: '18px' }}>
              Enter the OTP sent to <strong>{email}</strong> and choose a new password.
            </p>

            <form onSubmit={handleResetPassword}>
              <label>
                6-Digit OTP
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(event) => setOtp(event.target.value)}
                  placeholder="Enter 6-digit code"
                  required
                />
              </label>

              <label>
                New Password
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  maxLength={72}
                  required
                />
              </label>

              <button className="submit-button" type="submit" disabled={loading}>
                {loading ? 'Updating Password...' : 'Reset Password'}
              </button>

              <button
                type="button"
                className="secondary-btn"
                onClick={() => switchMode('login')}
              >
                ← Back to Login
              </button>
            </form>
          </>
        )}

        {message && <p className="success-message">{message}</p>}
        {error && <p className="error-message">{error}</p>}
      </section>
      
      </div>
    </main>
   
  )
}