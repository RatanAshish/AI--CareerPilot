import MockInterviewRoom from './MockInterviewRoom'
import JobsPage from './JobsPage'
import DashboardWidgets from './DashboardWidgets'
import ReactMarkdown from 'react-markdown'
import { useEffect, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
  Link,
  NavLink,
  Outlet,
} from 'react-router-dom'
import './App.css'

function WorkspaceLayout({ user, logout, children }) {
  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="sidebar-brand">
          <div className="brand-badge">🚀</div>
          <div>
            <h2>AI CareerPilot</h2>
            <p className="brand-tagline">Plan. Prepare. Achieve.</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className="sidebar-link">
            <span>🏠</span> Dashboard
          </NavLink>
          <NavLink to="/profile" className="sidebar-link">
            <span>👤</span> My Profile
          </NavLink>
          <NavLink to="/career-guidance" className="sidebar-link">
            <span>🧭</span> Career Guidance
          </NavLink>
          <NavLink to="/resume-analyzer" className="sidebar-link">
            <span>📄</span> Resume Analyzer
          </NavLink>
          <NavLink to="/mock-interview" className="sidebar-link">
            <span>🎥</span> Mock Interview
          </NavLink>
          <NavLink to="/jobs" className="sidebar-link">
            <span>💼</span> Jobs
          </NavLink>
        </nav>

        <button className="sidebar-logout" onClick={logout}>
          <span>🚪</span> Logout
        </button>

        <div className="sidebar-promo">
          <div className="promo-icon">🏆</div>
          <h4>Your Career, Our Mission</h4>
          <p>Get AI-powered guidance and land your dream job!</p>
        </div>
      </aside>

      <main className="dashboard-main">
        {children}
      </main>
    </div>
  )
}
function AppContent() {
  const navigate = useNavigate()
  const location = useLocation()

  const [isLogin, setIsLogin] = useState(true)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [profileLoading, setProfileLoading] = useState(false)
  const [user, setUser] = useState(null)
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [education, setEducation] = useState('')
  const [skills, setSkills] = useState('')
  const [interests, setInterests] = useState('')
  const [targetRole, setTargetRole] = useState('')
  const [roadmapLoading, setRoadmapLoading] = useState(false)
  const [roadmap, setRoadmap] = useState('')
  const [roadmapHistory, setRoadmapHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [sortOrder, setSortOrder] = useState('newest')
  const [profileMessage, setProfileMessage] = useState('')
  const [resumeFile, setResumeFile] = useState(null)
  const [resumeTargetRole, setResumeTargetRole] = useState('')
  const [resumeAnalysis, setResumeAnalysis] = useState('')
  const [resumeLoading, setResumeLoading] = useState(false)
  const [resumeError, setResumeError] = useState('')
  const [resumeHistory, setResumeHistory] = useState([])
  const [resumeHistoryLoading, setResumeHistoryLoading] = useState(false)
  const [interviewRole, setInterviewRole] = useState('')
  const [interviewType, setInterviewType] = useState('Technical')
  const [interviewDifficulty, setInterviewDifficulty] = useState('Medium')
  const [interviewQuestions, setInterviewQuestions] = useState([])
  const [interviewAnswers, setInterviewAnswers] = useState([])
  const [interviewFeedback, setInterviewFeedback] = useState('')
  const [interviewLoading, setInterviewLoading] = useState(false)
  const [interviewEvaluating, setInterviewEvaluating] = useState(false)
  const [interviewError, setInterviewError] = useState('')
  const [interviewHistory, setInterviewHistory] = useState([])
  const [interviewHistoryLoading, setInterviewHistoryLoading] = useState(false)
  const [interviewActive, setInterviewActive] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('careerpilot_token')

    if (!token) {
      setCheckingAuth(false)
      return
    }

    loadProfile(token)
      .then(() => {
        if (location.pathname === '/' || location.pathname === '/login') {
          navigate('/dashboard', { replace: true })
        }
      })
      .catch(() => {
        localStorage.removeItem('careerpilot_token')
        setUser(null)
      })
      .finally(() => setCheckingAuth(false))
  }, [])

  async function loadProfile(token) {
    const response = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })

    const text = await response.text()
    const data = text ? JSON.parse(text) : {}

    if (!response.ok) {
      throw new Error(data.error || 'Could not load profile')
    }

    setUser(data)
    return data
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setError('')
    setLoading(true)

    try {
      const endpoint = isLogin
        ? '/api/auth/login'
        : '/api/auth/register'

      const body = isLogin
        ? { email, password }
        : { name, email, password }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const text = await response.text()
      const data = text ? JSON.parse(text) : {}

      if (!response.ok) {
        throw new Error(data.error || 'Request failed')
      }

      if (isLogin && data.token) {
        localStorage.setItem('careerpilot_token', data.token)
        await loadProfile(data.token)
        navigate('/dashboard', { replace: true })
      } else {
        setMessage(data.message || 'Registration successful')
        setPassword('')
        setIsLogin(true)
      }
    } catch (err) {
      setError(err.message || 'Could not connect to backend')
    } finally {
      setLoading(false)
    }
  }
  async function generateRoadmap() {
  if (!education.trim() || !skills.trim() || !interests.trim() || !targetRole.trim()) {
    setError('Please fill in all career profile fields.')
    return
  }

  setError('')
  setRoadmap('')
  setRoadmapLoading(true)

  try {
    const token = localStorage.getItem('careerpilot_token')

const response = await fetch('/api/career/roadmap', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  },
      body: JSON.stringify({
        education,
        skills,
        interests,
        targetRole,
      }),
    })

    const data = await response.text()

    if (!response.ok) {
      throw new Error(data || 'Failed to generate roadmap')
    }

    setRoadmap(data)
  } catch (err) {
    setError(err.message || 'Something went wrong')
  } finally {
    setRoadmapLoading(false)
  }
}
async function loadRoadmapHistory() {
  const token = localStorage.getItem('careerpilot_token')

  setHistoryLoading(true)
  setHistoryError('')

  try {
    const response = await fetch('/api/career/history', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Failed to load roadmap history')
    }

    setRoadmapHistory(data)
  } catch (err) {
    setHistoryError(err.message || 'Could not load roadmap history')
  } finally {
    setHistoryLoading(false)
  }
}
async function loadCareerProfile() {
  const token = localStorage.getItem('careerpilot_token')

  try {
    const response = await fetch('/api/auth/career-profile', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw new Error('Failed to load career profile')
    }

    const data = await response.json()

    setEducation(data.education || '')
    setSkills(data.skills || '')
    setInterests(data.interests || '')
    setTargetRole(data.targetRole || '')
  } catch (err) {
    setError(err.message)
  }
}
async function saveCareerProfile() {
  const token = localStorage.getItem('careerpilot_token')

  try {
    const response = await fetch('/api/auth/career-profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        education,
        skills,
        interests,
        targetRole,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Failed to save career profile')
    }

    alert('Career profile saved successfully!')
  } catch (err) {
    setError(err.message)
  }
}
useEffect(() => {
  if (user && location.pathname === '/career-guidance') {
    loadRoadmapHistory()
    loadCareerProfile()
  }

if (user && location.pathname === '/resume-analyzer') {
    loadResumeHistory()
  }
  if (user && location.pathname === '/mock-interview') {
    loadInterviewHistory()
  }
}, [user, location.pathname])
async function deleteRoadmap(id) {
  const confirmDelete = window.confirm(
    'Are you sure you want to delete this roadmap?'
  )

  if (!confirmDelete) return

  const token = localStorage.getItem('careerpilot_token')

  try {
    const response = await fetch(`/api/career/history/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw new Error('Failed to delete roadmap')
    }

    await loadRoadmapHistory()

    setRoadmap('')
  } catch (err) {
    setHistoryError(err.message)
  }
}
async function saveProfile() {
  const token = localStorage.getItem('careerpilot_token')

  setProfileLoading(true)
  setError('')
  setProfileMessage('')

  try {
    const response = await fetch('/api/auth/me', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name: name.trim() }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Could not update profile')
    }

    setUser(data)
    setName(data.name)
    setIsEditingProfile(false)
    setProfileMessage('Profile updated successfully!')
  } catch (err) {
    setError(err.message || 'Could not update profile')
  } finally {
    setProfileLoading(false)
  }
}
async function analyzeResume() {
    if (!resumeFile) {
      setResumeError('Please select a PDF resume first.')
      return
    }

    setResumeError('')
    setResumeAnalysis('')
    setResumeLoading(true)

    try {
      const token = localStorage.getItem('careerpilot_token')
      const formData = new FormData()
      formData.append('file', resumeFile)
      formData.append('targetRole', resumeTargetRole)

      const response = await fetch('/api/resume/analyze', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })

      const text = await response.text()
      const data = text ? JSON.parse(text) : {}

      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze resume')
      }

      setResumeAnalysis(data.analysis || '')
      await loadResumeHistory()
    } catch (err) {
      setResumeError(err.message || 'Could not analyze resume')
    } finally {
      setResumeLoading(false)
    }
  }

  async function loadResumeHistory() {
    const token = localStorage.getItem('careerpilot_token')
    setResumeHistoryLoading(true)

    try {
      const response = await fetch('/api/resume/history', {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        throw new Error('Failed to load resume history')
      }

      const data = await response.json()
      setResumeHistory(data)
    } catch (err) {
      setResumeError(err.message || 'Could not load resume history')
    } finally {
      setResumeHistoryLoading(false)
    }
  }

  async function deleteResumeHistory(id) {
    const confirmDelete = window.confirm('Delete this saved resume analysis?')
    if (!confirmDelete) return

    const token = localStorage.getItem('careerpilot_token')

    try {
      const response = await fetch(`/api/resume/history/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        throw new Error('Failed to delete resume analysis')
      }

      await loadResumeHistory()
      setResumeAnalysis('')
    } catch (err) {
      setResumeError(err.message || 'Could not delete resume analysis')
    }
  }
  async function generateInterviewQuestions() {
    if (!interviewRole.trim()) {
      setInterviewError('Please enter a target job role.')
      return
    }

    setInterviewError('')
    setInterviewFeedback('')
    setInterviewQuestions([])
    setInterviewAnswers([])
    setInterviewLoading(true)

    try {
      const token = localStorage.getItem('careerpilot_token')
      const response = await fetch('/api/interview/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetRole: interviewRole,
          interviewType,
          difficulty: interviewDifficulty,
        }),
      })

      const text = await response.text()
      const data = text ? JSON.parse(text) : {}

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate questions')
      }

      const qs = data.questions || []
      setInterviewQuestions(qs)
      setInterviewAnswers(qs.map(() => ''))
    } catch (err) {
      setInterviewError(err.message || 'Could not generate questions')
    } finally {
      setInterviewLoading(false)
    }
  }

  async function evaluateInterview() {
    setInterviewError('')
    setInterviewEvaluating(true)

    try {
      const token = localStorage.getItem('careerpilot_token')
      const response = await fetch('/api/interview/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetRole: interviewRole,
          interviewType,
          difficulty: interviewDifficulty,
          questions: interviewQuestions,
          answers: interviewAnswers,
        }),
      })

      const text = await response.text()
      const data = text ? JSON.parse(text) : {}

      if (!response.ok) {
        throw new Error(data.error || 'Failed to evaluate answers')
      }

      setInterviewFeedback(data.feedback || '')
      await loadInterviewHistory()
    } catch (err) {
      setInterviewError(err.message || 'Could not evaluate answers')
    } finally {
      setInterviewEvaluating(false)
    }
  }

  async function loadInterviewHistory() {
    const token = localStorage.getItem('careerpilot_token')
    setInterviewHistoryLoading(true)

    try {
      const response = await fetch('/api/interview/history', {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        throw new Error('Failed to load interview history')
      }

      const data = await response.json()
      setInterviewHistory(data)
    } catch (err) {
      setInterviewError(err.message || 'Could not load interview history')
    } finally {
      setInterviewHistoryLoading(false)
    }
  }

  async function deleteInterviewHistory(id) {
    const confirmDelete = window.confirm('Delete this saved mock interview?')
    if (!confirmDelete) return

    const token = localStorage.getItem('careerpilot_token')

    try {
      const response = await fetch(`/api/interview/history/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        throw new Error('Failed to delete mock interview')
      }

      await loadInterviewHistory()
      setInterviewFeedback('')
    } catch (err) {
      setInterviewError(err.message || 'Could not delete mock interview')
    }
  }
  function logout() {
    localStorage.removeItem('careerpilot_token')
    setUser(null)
    setPassword('')
    setMessage('You have logged out successfully.')
    setIsLogin(true)
    navigate('/login', { replace: true })
  }

  if (checkingAuth) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <h1>AI CareerPilot</h1>
          <p className="subtitle">Checking your session...</p>
        </section>
      </main>
    )
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <Navigate
            to={user ? '/dashboard' : '/login'}
            replace
          />
        }
      />

      <Route
        path="/login"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <main className="auth-page">
              <section className="auth-card">
                <h1>AI CareerPilot</h1>
                <p className="subtitle">
                  Your journey to career success starts here.
                </p>

                <div className="auth-tabs">
                  <button
                    type="button"
                    className={isLogin ? 'active' : ''}
                    onClick={() => {
                      setIsLogin(true)
                      setMessage('')
                      setError('')
                    }}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    className={!isLogin ? 'active' : ''}
                    onClick={() => {
                      setIsLogin(false)
                      setMessage('')
                      setError('')
                    }}
                  >
                    Register
                  </button>
                </div>

                <h2>
                  {isLogin ? 'Welcome back' : 'Create your account'}
                </h2>

                <form onSubmit={handleSubmit}>
                  {!isLogin && (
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

                  <button
                    className="submit-button"
                    type="submit"
                    disabled={loading}
                  >
                    {loading
                      ? 'Please wait...'
                      : isLogin
                        ? 'Login'
                        : 'Create account'}
                  </button>
                </form>

                {message && <p className="success-message">{message}</p>}
                {error && <p className="error-message">{error}</p>}
              </section>
            </main>
          )
        }
      />

         <Route
        path="/dashboard"
        element={
          user ? (
            <WorkspaceLayout user={user} logout={logout}>

              
                <header className="dashboard-header">
                  <div>
                    <p className="header-eyebrow">YOUR WORKSPACE</p>
                    <h1>Dashboard</h1>
                  </div>

                  <div className="header-user">
                    <div className="user-avatar">
                      {user.name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <strong>{user.name}</strong>
                      <p>{user.email}</p>
                    </div>
                  </div>
                </header>

               <section className="hero-banner">
                  <div className="hero-content">
                    <h2>Welcome back, {user.name}! 👋</h2>
                    <p>
                      Let's continue your journey towards a successful career.
                    </p>
                    <button
                      type="button"
                      className="hero-cta"
                      onClick={() => navigate('/career-guidance')}
                    >
                      🚀 Get Your Career Roadmap →
                    </button>
                  </div>
                </section>

                <section className="dashboard-section">
                  <h2 className="section-title-icon">⚡ Quick Actions</h2>

                  <div className="quick-actions-grid">
                    <div
                      className="quick-card quick-blue"
                      onClick={() => navigate('/career-guidance')}
                    >
                      <div className="quick-icon">🧭</div>
                      <div>
                        <h3>Generate Career Roadmap</h3>
                        <p>Get your personalized path</p>
                      </div>
                    </div>

                    <div
                      className="quick-card quick-green"
                      onClick={() => navigate('/resume-analyzer')}
                    >
                      <div className="quick-icon">📄</div>
                      <div>
                        <h3>Analyze Resume</h3>
                        <p>Improve your resume</p>
                      </div>
                    </div>

                    <div
                      className="quick-card quick-purple"
                      onClick={() => navigate('/mock-interview')}
                    >
                      <div className="quick-icon">🎥</div>
                      <div>
                        <h3>Start Mock Interview</h3>
                        <p>Practice with AI</p>
                      </div>
                    </div>

                    <div
                      className="quick-card quick-orange"
                      onClick={() => navigate('/jobs')}
                    >
                      <div className="quick-icon">💼</div>
                      <div>
                        <h3>Explore Jobs</h3>
                        <p>Find your dream job</p>
                      </div>
                    </div>
                  </div>
                </section>

               <DashboardWidgets user={user} navigate={navigate} />

                <footer className="dashboard-footer">
                  Signed in as {user.email}
                  <span>Account authenticated</span>
                </footer>
              
            </WorkspaceLayout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      <Route
  path="/profile"
  element={
    user ? (
      <WorkspaceLayout user={user} logout={logout}>
        <header className="dashboard-header">
          <div>
            <p className="header-eyebrow">YOUR WORKSPACE</p>
            <h1>My Profile</h1>
          </div>
        </header>

        <section className="profile-section">
          <h2>Account Information</h2>
          <p className="section-description">
            Your account information.
          </p>
          {profileMessage && (
  <p className="success-message">{profileMessage}</p>
)}
{error && <p className="error-message">{error}</p>}

          <div className="profile-card">
            <div className="profile-avatar">
              {user.name?.charAt(0).toUpperCase()}
            </div>

            <div className="profile-details">
              <div>
                <label>Full Name</label>
                <p>{user.name}</p>
              </div>

              <div>
                <label>Email Address</label>
                <p>{user.email}</p>
              </div>
            </div>
          </div>

          <button
            className="edit-profile-btn"
            onClick={() => {
              setName(user.name)
              setIsEditingProfile(true)
            }}
          >
            Edit Profile
          </button>

          {isEditingProfile && (
            <div className="profile-edit-form">
              <label>
                Full Name
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>

            <button
  className="edit-profile-btn"
  onClick={saveProfile}
  disabled={profileLoading}
>
  {profileLoading ? 'Saving...' : 'Save Changes'}
</button>

              <button
                className="edit-profile-btn"
                onClick={() => setIsEditingProfile(false)}
              >
                Cancel
              </button>
            </div>
          )}
        </section>
      </WorkspaceLayout>
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>
<Route
  path="/career-guidance"
  element={
    user ? (
      <WorkspaceLayout user={user} logout={logout}>
        <header className="dashboard-header">
          <div>
            <p className="header-eyebrow">YOUR WORKSPACE</p>
            <h1>Career Guidance</h1>
          </div>
        </header>

       <section className="dashboard-intro">
  <h2>Career Profile</h2>
  <p>
    Tell us about your education, skills and interests
    to get personalized career guidance.
  </p>

  <div className="career-form">
    <label>
      Education
      <input
        value={education}
        onChange={(event) => setEducation(event.target.value)}
        placeholder="e.g. B.Tech Computer Science"
      />
    </label>

    <label>
      Technical Skills
      <input
        value={skills}
        onChange={(event) => setSkills(event.target.value)}
        placeholder="e.g. Java, SQL, React"
      />
    </label>

    <label>
      Interests
      <input
        value={interests}
        onChange={(event) => setInterests(event.target.value)}
        placeholder="e.g. Backend Development, AI"
      />
    </label>

    <label>
      Target Job Role
      <input
        value={targetRole}
        onChange={(event) => setTargetRole(event.target.value)}
        placeholder="e.g. Java Backend Developer"
      />
    </label>
  </div>
 <div className="career-actions">
  <button
    type="button"
    className="edit-profile-btn"
    onClick={generateRoadmap}
    disabled={roadmapLoading}
  >
    {roadmapLoading ? 'Generating...' : 'Generate Career Roadmap'}
  </button>

  <button
    type="button"
    className="secondary-btn"
    onClick={saveCareerProfile}
  >
    Save Career Profile
  </button>

  <button
    type="button"
    className="secondary-btn"
    onClick={loadRoadmapHistory}
    disabled={historyLoading}
  >
    {historyLoading ? 'Loading History...' : 'View Saved Roadmaps'}
  </button>
</div>
{roadmap && (
  <>
    <div className="roadmap-result">
      <ReactMarkdown>{roadmap}</ReactMarkdown>
    </div>

    <button
      type="button"
      className="edit-profile-btn"
      onClick={() => window.print()}
    >
      Download Roadmap as PDF
    </button>
  </>
)}
{error && <p className="error-message">{error}</p>}
<div className="roadmap-history">
  <h2>Saved Roadmap History</h2>
  <div className="roadmap-filters">
  <select
    value={sortOrder}
    onChange={(event) => setSortOrder(event.target.value)}
  >
    <option value="newest">Newest First</option>
    <option value="oldest">Oldest First</option>
  </select>

  <input
    type="text"
    placeholder="Search by target job role..."
    value={searchTerm}
    onChange={(event) => setSearchTerm(event.target.value)}
  />
</div>

  {historyLoading && <p>Loading saved roadmaps...</p>}

  {historyError && (
    <p className="error-message">{historyError}</p>
  )}

  {!historyLoading && roadmapHistory.length === 0 && !historyError && (
    <p>No saved roadmaps found. Generate your first roadmap!</p>
  )}

  {roadmapHistory
  .filter((item) =>
    (item.targetRole || '')
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  )
  .sort((a, b) => {
    const dateA = new Date(a.createdAt).getTime()
    const dateB = new Date(b.createdAt).getTime()

    return sortOrder === 'newest'
      ? dateB - dateA
      : dateA - dateB
  })
  .map((item) => (
    <div className="summary-card" key={item.id}>
      <h3>{item.targetRole}</h3>

      <p><strong>Education:</strong> {item.education}</p>

      <p>
        <strong>Created:</strong>{' '}
        {new Date(item.createdAt).toLocaleString()}
      </p>

      <div className="card-actions">
        <button
          type="button"
          className="edit-profile-btn"
          onClick={() => setRoadmap(item.roadmapText)}
        >
          View Roadmap
        </button>

        <button
          type="button"
          className="danger-btn"
          onClick={() => deleteRoadmap(item.id)}
        >
          Delete Roadmap
        </button>
      </div>
    </div>
  ))}
</div>
</section>
      </WorkspaceLayout>
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>
<Route
  path="/resume-analyzer"
  element={
    user ? (
      <WorkspaceLayout user={user} logout={logout}>
        <header className="dashboard-header">
          <div>
            <p className="header-eyebrow">YOUR WORKSPACE</p>
            <h1>AI Resume Analyzer</h1>
          </div>
        </header>

        <section className="resume-analyzer-section">
          <h2>Analyze Your Resume</h2>
          <p>
            Upload your resume to get AI-powered feedback and
            improvement suggestions.
          </p>

          <div className="career-form" style={{ marginBottom: '20px' }}>
            <label>
              Target Job Role (Optional)
              <input
                value={resumeTargetRole}
                onChange={(event) => setResumeTargetRole(event.target.value)}
                placeholder="e.g. Java Backend Intern, SDE Intern"
              />
            </label>
          </div>

          <div className="resume-upload-box">
            <input
              type="file"
              accept=".pdf"
              onChange={(event) => {
                setResumeFile(event.target.files?.[0] || null)
                setResumeError('')
              }}
            />
            <p>
              {resumeFile
                ? `Selected: ${resumeFile.name}`
                : 'Choose your resume in PDF format'}
            </p>
          </div>

          <button
            type="button"
            className="edit-profile-btn"
            onClick={analyzeResume}
            disabled={resumeLoading}
          >
            {resumeLoading ? 'Analyzing Resume...' : 'Analyze Resume'}
          </button>

          {resumeError && <p className="error-message">{resumeError}</p>}

          {resumeAnalysis && (
            <>
              <div className="roadmap-result">
                <ReactMarkdown>{resumeAnalysis}</ReactMarkdown>
              </div>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => window.print()}
              >
                Download Analysis as PDF
              </button>
            </>
          )}

          <div className="roadmap-history">
            <h2>Saved Resume Analyses</h2>

            {resumeHistoryLoading && <p>Loading saved analyses...</p>}

            {!resumeHistoryLoading && resumeHistory.length === 0 && (
              <p>No saved resume analyses yet. Upload a resume to get started!</p>
            )}

            {resumeHistory.map((item) => (
              <div className="summary-card" key={item.id}>
                <h3>{item.fileName}</h3>
                <p><strong>Target Role:</strong> {item.targetRole}</p>
                <p>
                  <strong>Analyzed:</strong>{' '}
                  {new Date(item.createdAt).toLocaleString()}
                </p>

                <div className="card-actions">
                  <button
                    type="button"
                    className="edit-profile-btn"
                    onClick={() => setResumeAnalysis(item.analysisText)}
                  >
                    View Analysis
                  </button>

                  <button
                    type="button"
                    className="danger-btn"
                    onClick={() => deleteResumeHistory(item.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </WorkspaceLayout>
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>
<Route
  path="/mock-interview"
  element={
    user ? (
      <WorkspaceLayout user={user} logout={logout}>
        <header className="dashboard-header">
          <div>
            <p className="header-eyebrow">YOUR WORKSPACE</p>
            <h1>Mock Interview</h1>
          </div>
        </header>

        <section className="dashboard-intro">
          <h2>Start a Mock Interview</h2>
          <p>
            Choose your target role, round type, and difficulty to get 5 AI-generated
            interview questions and detailed feedback.
          </p>

          <div className="career-form">
            <label>
              Target Job Role
              <input
                value={interviewRole}
                onChange={(event) => setInterviewRole(event.target.value)}
                placeholder="e.g. Java Backend Intern, SDE Intern"
              />
            </label>

            <label>
              Interview Type
              <select
                value={interviewType}
                onChange={(event) => setInterviewType(event.target.value)}
              >
                <option value="Technical">Technical</option>
                <option value="HR">HR / Behavioral</option>
                <option value="Mixed">Mixed (Technical + HR)</option>
              </select>
            </label>

            <label>
              Difficulty
              <select
                value={interviewDifficulty}
                onChange={(event) => setInterviewDifficulty(event.target.value)}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </label>
          </div>

          <div className="career-actions">
            <button
              type="button"
              className="edit-profile-btn"
              onClick={() => {
                if (!interviewRole.trim()) {
                  setInterviewError('Please enter a target job role.')
                  return
                }
                setInterviewError('')
                setInterviewFeedback('')
                setInterviewActive(true)
              }}
              disabled={interviewActive}
            >
              {interviewActive ? 'Interview In Progress...' : '🎥 Start Live Mock Interview'}
            </button>
          </div>

          {interviewError && <p className="error-message">{interviewError}</p>}

         {interviewActive && (
            <MockInterviewRoom
              targetRole={interviewRole}
              interviewType={interviewType}
              difficulty={interviewDifficulty}
              onComplete={async (feedbackText) => {
                setInterviewFeedback(feedbackText)
                setInterviewActive(false)
                await loadInterviewHistory()
              }}
              onCancel={() => setInterviewActive(false)}
            />
          )}
          {interviewFeedback && (
            <>
              <div className="roadmap-result">
                <ReactMarkdown>{interviewFeedback}</ReactMarkdown>
              </div>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => window.print()}
              >
                Download Feedback as PDF
              </button>
            </>
          )}

          <div className="roadmap-history">
            <h2>Saved Mock Interviews</h2>

            {interviewHistoryLoading && <p>Loading interview history...</p>}

            {!interviewHistoryLoading && interviewHistory.length === 0 && (
              <p>No saved mock interviews yet. Complete a session to see feedback here!</p>
            )}

            {interviewHistory.map((item) => (
              <div className="summary-card" key={item.id}>
                <h3>{item.targetRole}</h3>
                <p>
                  <strong>Round:</strong> {item.interviewType} ({item.difficulty})
                </p>
                <p>
                  <strong>Completed:</strong>{' '}
                  {new Date(item.createdAt).toLocaleString()}
                </p>

                <div className="card-actions">
                  <button
                    type="button"
                    className="edit-profile-btn"
                    onClick={() => setInterviewFeedback(item.feedbackText)}
                  >
                    View Feedback
                  </button>

                  <button
                    type="button"
                    className="danger-btn"
                    onClick={() => deleteInterviewHistory(item.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </WorkspaceLayout>
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>
<Route
  path="/jobs"
  element={
    user ? (
      <WorkspaceLayout user={user} logout={logout}>
        <header className="dashboard-header">
          <div>
            <p className="header-eyebrow">YOUR WORKSPACE</p>
            <h1>Job Recommendations</h1>
          </div>
        </header>

        <JobsPage />
      </WorkspaceLayout>
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>
<Route
        path="*"
        element={
          <Navigate to={user ? '/dashboard' : '/login'} replace />
        }
      />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}

export default App
