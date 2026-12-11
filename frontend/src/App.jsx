import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
  NavLink,
} from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import {
  ArrowRight,
  Briefcase,
  Compass,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  User,
  Video,
  X,
} from 'lucide-react'
import DashboardWidgets from './DashboardWidgets'
import AuthPage from './AuthPage'
import './App.css'

const MockInterviewRoom = lazy(() => import('./MockInterviewRoom'))
const JobsPage = lazy(() => import('./JobsPage'))

const TOKEN_KEY = 'careerpilot_token'
const USER_CACHE_KEY = 'careerpilot_user'
const DASHBOARD_CACHE_KEY = 'careerpilot_dashboard_cache'

function getCachedUser() {
  try {
    const raw = localStorage.getItem(USER_CACHE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function HistorySkeleton() {
  return (
    <div className="skeleton-stack" aria-busy="true" aria-label="Loading items">
      {[1, 2, 3].map((n) => (
        <div className="summary-card skeleton-card" key={n}>
          <div className="skeleton-line skeleton-title" />
          <div className="skeleton-line skeleton-medium" />
          <div className="skeleton-line skeleton-short" />
        </div>
      ))}
    </div>
  )
}

function RouteFallback() {
  return (
    <div className="skeleton-stack" aria-busy="true" aria-label="Loading view">
      <div className="summary-card skeleton-card">
        <div className="skeleton-line skeleton-title" />
        <div className="skeleton-line skeleton-full" />
        <div className="skeleton-line skeleton-medium" />
      </div>
    </div>
  )
}

function WorkspaceLayout({ user, logout, children }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const closeMenu = () => setMobileOpen(false)

  return (
    <div className="dashboard-layout">
      <div className="mobile-topbar">
        <div className="mobile-brand">
          <div className="brand-badge">
            <Compass size={16} strokeWidth={2.2} />
          </div>
          <span>AI CareerPilot</span>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="sidebar-backdrop" onClick={closeMenu} aria-hidden="true" />
      )}

      <aside className={`dashboard-sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-top">
          <div className="sidebar-brand">
            <div className="brand-badge">
              <Compass size={17} strokeWidth={2.2} />
            </div>
            <div>
              <h2>AI CareerPilot</h2>
              <p className="brand-tagline">Placement workspace</p>
            </div>
          </div>

          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className="sidebar-link" onClick={closeMenu}>
              <LayoutDashboard size={17} strokeWidth={1.8} />
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/career-guidance" className="sidebar-link" onClick={closeMenu}>
              <Compass size={17} strokeWidth={1.8} />
              <span>Career Guidance</span>
            </NavLink>
            <NavLink to="/resume-analyzer" className="sidebar-link" onClick={closeMenu}>
              <FileText size={17} strokeWidth={1.8} />
              <span>Resume Analyzer</span>
            </NavLink>
            <NavLink to="/mock-interview" className="sidebar-link" onClick={closeMenu}>
              <Video size={17} strokeWidth={1.8} />
              <span>Mock Interview</span>
            </NavLink>
            <NavLink to="/jobs" className="sidebar-link" onClick={closeMenu}>
              <Briefcase size={17} strokeWidth={1.8} />
              <span>Jobs</span>
            </NavLink>
            <NavLink to="/profile" className="sidebar-link" onClick={closeMenu}>
              <User size={17} strokeWidth={1.8} />
              <span>Profile</span>
            </NavLink>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="user-avatar">
              {user.name?.charAt(0).toUpperCase()}
            </div>
            <div className="sidebar-user-meta">
              <strong>{user.name}</strong>
              <p>{user.email}</p>
            </div>
          </div>

          <button type="button" className="sidebar-logout" onClick={logout}>
            <LogOut size={15} strokeWidth={1.8} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <main className="dashboard-main">{children}</main>
    </div>
  )
}

function AppContent() {
  const navigate = useNavigate()
  const location = useLocation()

  const loadedRef = useRef({
    roadmap: false,
    careerProfile: false,
    resume: false,
    interview: false,
  })

  const [user, setUser] = useState(() =>
    localStorage.getItem(TOKEN_KEY) ? getCachedUser() : null
  )
  const [checkingAuth, setCheckingAuth] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY) && !getCachedUser())
  )

  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')
  const [isEditingProfile, setIsEditingProfile] = useState(false)

  const [education, setEducation] = useState('')
  const [skills, setSkills] = useState('')
  const [interests, setInterests] = useState('')
  const [targetRole, setTargetRole] = useState('')
  const [careerSaving, setCareerSaving] = useState(false)
  const [careerMessage, setCareerMessage] = useState('')
  const [roadmapLoading, setRoadmapLoading] = useState(false)
  const [roadmap, setRoadmap] = useState('')
  const [roadmapHistory, setRoadmapHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [sortOrder, setSortOrder] = useState('newest')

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
  const [interviewFeedback, setInterviewFeedback] = useState('')
  const [interviewError, setInterviewError] = useState('')
  const [interviewHistory, setInterviewHistory] = useState([])
  const [interviewHistoryLoading, setInterviewHistoryLoading] = useState(false)
  const [interviewActive, setInterviewActive] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) {
      setCheckingAuth(false)
      return
    }

    if (user && (location.pathname === '/' || location.pathname === '/login')) {
      navigate('/dashboard', { replace: true })
    }

    loadProfile(token)
      .then(() => {
        if (location.pathname === '/' || location.pathname === '/login') {
          navigate('/dashboard', { replace: true })
        }
      })
      .catch((err) => {
        const isUnauthorized = err.status === 401 || err.status === 403
        if (isUnauthorized || !getCachedUser()) {
          localStorage.removeItem(TOKEN_KEY)
          localStorage.removeItem(USER_CACHE_KEY)
          setUser(null)
        }
      })
      .finally(() => setCheckingAuth(false))
  }, [])

  useEffect(() => {
    setError('')
    setProfileMessage('')
    setCareerMessage('')

    if (!user) return

    if (location.pathname === '/career-guidance') {
      loadRoadmapHistory()
      loadCareerProfile()
    } else if (location.pathname === '/resume-analyzer') {
      loadResumeHistory()
    } else if (location.pathname === '/mock-interview') {
      loadInterviewHistory()
    }
  }, [user, location.pathname])

  const filteredRoadmaps = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return roadmapHistory
      .filter((item) => (item.targetRole || '').toLowerCase().includes(query))
      .sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime()
        const dateB = new Date(b.createdAt).getTime()
        return sortOrder === 'newest' ? dateB - dateA : dateA - dateB
      })
  }, [roadmapHistory, searchTerm, sortOrder])

  async function loadProfile(token) {
    const response = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })

    const text = await response.text()
    let data = {}
    try {
      data = text ? JSON.parse(text) : {}
    } catch {
      data = {}
    }

    if (!response.ok) {
      const err = new Error(data.error || 'Could not load profile')
      err.status = response.status
      throw err
    }

    setUser(data)
    localStorage.setItem(USER_CACHE_KEY, JSON.stringify(data))
    return data
  }

  async function generateRoadmap() {
    if (!education.trim() || !skills.trim() || !interests.trim() || !targetRole.trim()) {
      setError('Fill in all four career profile fields before generating.')
      return
    }

    setError('')
    setCareerMessage('')
    setRoadmap('')
    setRoadmapLoading(true)

    try {
      const token = localStorage.getItem(TOKEN_KEY)
      const response = await fetch('/api/career/roadmap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ education, skills, interests, targetRole }),
      })

      const data = await response.text()
      if (!response.ok) {
        throw new Error(data || 'Failed to generate roadmap')
      }

      setRoadmap(data)
      sessionStorage.removeItem(DASHBOARD_CACHE_KEY)
      loadRoadmapHistory(true)
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setRoadmapLoading(false)
    }
  }

  async function loadRoadmapHistory(force = false) {
    if (!force && loadedRef.current.roadmap) return

    const token = localStorage.getItem(TOKEN_KEY)
    setHistoryLoading(true)
    setHistoryError('')

    try {
      const response = await fetch('/api/career/history', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Failed to load roadmap history')
      }

      setRoadmapHistory(data)
      loadedRef.current.roadmap = true
    } catch (err) {
      setHistoryError(err.message || 'Could not load roadmap history')
    } finally {
      setHistoryLoading(false)
    }
  }

  async function loadCareerProfile(force = false) {
    if (!force && loadedRef.current.careerProfile) return

    const token = localStorage.getItem(TOKEN_KEY)
    try {
      const response = await fetch('/api/auth/career-profile', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        throw new Error('Failed to load career profile')
      }

      const data = await response.json()
      setEducation(data.education || '')
      setSkills(data.skills || '')
      setInterests(data.interests || '')
      setTargetRole(data.targetRole || '')
      loadedRef.current.careerProfile = true
    } catch (err) {
      setError(err.message)
    }
  }

  async function saveCareerProfile() {
    const token = localStorage.getItem(TOKEN_KEY)
    setCareerSaving(true)
    setError('')
    setCareerMessage('')

    try {
      const response = await fetch('/api/auth/career-profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ education, skills, interests, targetRole }),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save career profile')
      }

      setCareerMessage('Career profile saved.')
    } catch (err) {
      setError(err.message)
    } finally {
      setCareerSaving(false)
    }
  }

  async function deleteRoadmap(id) {
    if (!window.confirm('Delete this saved roadmap?')) return

    const token = localStorage.getItem(TOKEN_KEY)
    try {
      const response = await fetch(`/api/career/history/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        throw new Error('Failed to delete roadmap')
      }

      setRoadmapHistory((prev) => prev.filter((item) => item.id !== id))
      sessionStorage.removeItem(DASHBOARD_CACHE_KEY)
      setRoadmap('')
    } catch (err) {
      setHistoryError(err.message)
    }
  }

  async function saveProfile() {
    if (!name.trim()) {
      setError('Name cannot be empty.')
      return
    }

    const token = localStorage.getItem(TOKEN_KEY)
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
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(data))
      setName(data.name)
      setIsEditingProfile(false)
      setProfileMessage('Profile updated.')
    } catch (err) {
      setError(err.message || 'Could not update profile')
    } finally {
      setProfileLoading(false)
    }
  }

  async function analyzeResume() {
    if (!resumeFile) {
      setResumeError('Select a PDF resume first.')
      return
    }

    setResumeError('')
    setResumeAnalysis('')
    setResumeLoading(true)

    try {
      const token = localStorage.getItem(TOKEN_KEY)
      const formData = new FormData()
      formData.append('file', resumeFile)
      formData.append('targetRole', resumeTargetRole)

      const response = await fetch('/api/resume/analyze', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      })

      const text = await response.text()
      const data = text ? JSON.parse(text) : {}
      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze resume')
      }

      setResumeAnalysis(data.analysis || '')
      sessionStorage.removeItem(DASHBOARD_CACHE_KEY)
      await loadResumeHistory(true)
    } catch (err) {
      setResumeError(err.message || 'Could not analyze resume')
    } finally {
      setResumeLoading(false)
    }
  }

  async function loadResumeHistory(force = false) {
    if (!force && loadedRef.current.resume) return

    const token = localStorage.getItem(TOKEN_KEY)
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
      loadedRef.current.resume = true
    } catch (err) {
      setResumeError(err.message || 'Could not load resume history')
    } finally {
      setResumeHistoryLoading(false)
    }
  }

  async function deleteResumeHistory(id) {
    if (!window.confirm('Delete this saved resume analysis?')) return

    const token = localStorage.getItem(TOKEN_KEY)
    try {
      const response = await fetch(`/api/resume/history/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        throw new Error('Failed to delete resume analysis')
      }

      setResumeHistory((prev) => prev.filter((item) => item.id !== id))
      sessionStorage.removeItem(DASHBOARD_CACHE_KEY)
      setResumeAnalysis('')
    } catch (err) {
      setResumeError(err.message || 'Could not delete resume analysis')
    }
  }

  async function loadInterviewHistory(force = false) {
    if (!force && loadedRef.current.interview) return

    const token = localStorage.getItem(TOKEN_KEY)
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
      loadedRef.current.interview = true
    } catch (err) {
      setInterviewError(err.message || 'Could not load interview history')
    } finally {
      setInterviewHistoryLoading(false)
    }
  }

  async function deleteInterviewHistory(id) {
    if (!window.confirm('Delete this saved mock interview?')) return

    const token = localStorage.getItem(TOKEN_KEY)
    try {
      const response = await fetch(`/api/interview/history/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        throw new Error('Failed to delete mock interview')
      }

      setInterviewHistory((prev) => prev.filter((item) => item.id !== id))
      sessionStorage.removeItem(DASHBOARD_CACHE_KEY)
      setInterviewFeedback('')
    } catch (err) {
      setInterviewError(err.message || 'Could not delete mock interview')
    }
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_CACHE_KEY)
    sessionStorage.removeItem(DASHBOARD_CACHE_KEY)
    loadedRef.current = {
      roadmap: false,
      careerProfile: false,
      resume: false,
      interview: false,
    }
    setUser(null)
    setRoadmap('')
    setRoadmapHistory([])
    setResumeAnalysis('')
    setResumeHistory([])
    setInterviewFeedback('')
    setInterviewHistory([])
    setInterviewActive(false)
    navigate('/login', { replace: true })
  }

  if (checkingAuth) {
    return (
      <main className="session-loader">
        <div className="session-loader-inner">
          <div className="brand-badge">
            <Compass size={18} strokeWidth={2.2} />
          </div>
          <p>Opening workspace…</p>
        </div>
      </main>
    )
  }

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there'

  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={user ? '/dashboard' : '/login'} replace />}
      />

      <Route
        path="/login"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <AuthPage
              onLoginSuccess={async (token) => {
                localStorage.setItem(TOKEN_KEY, token)
                await loadProfile(token)
                navigate('/dashboard', { replace: true })
              }}
            />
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
                  <p className="header-eyebrow">Overview</p>
                  <h1>Welcome back, {firstName}</h1>
                  <p className="header-subtitle">
                    Pick up where you left off across roadmaps, resume reviews, and interviews.
                  </p>
                </div>

                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => navigate('/career-guidance')}
                >
                  <span>New roadmap</span>
                  <ArrowRight size={15} />
                </button>
              </header>

              <section className="dashboard-section">
                <h2 className="section-heading">Quick actions</h2>

                <div className="quick-actions-grid">
                  <button
                    type="button"
                    className="quick-card"
                    onClick={() => navigate('/career-guidance')}
                  >
                    <div className="quick-icon">
                      <Compass size={18} strokeWidth={1.8} />
                    </div>
                    <div className="quick-card-body">
                      <h3>Career roadmap</h3>
                      <p>Generate a role-specific prep plan</p>
                    </div>
                    <ArrowRight size={15} className="quick-arrow" />
                  </button>

                  <button
                    type="button"
                    className="quick-card"
                    onClick={() => navigate('/resume-analyzer')}
                  >
                    <div className="quick-icon">
                      <FileText size={18} strokeWidth={1.8} />
                    </div>
                    <div className="quick-card-body">
                      <h3>Resume review</h3>
                      <p>Check ATS alignment and bullet strength</p>
                    </div>
                    <ArrowRight size={15} className="quick-arrow" />
                  </button>

                  <button
                    type="button"
                    className="quick-card"
                    onClick={() => navigate('/mock-interview')}
                  >
                    <div className="quick-icon">
                      <Video size={18} strokeWidth={1.8} />
                    </div>
                    <div className="quick-card-body">
                      <h3>Mock interview</h3>
                      <p>Run a voice round with scored feedback</p>
                    </div>
                    <ArrowRight size={15} className="quick-arrow" />
                  </button>

                  <button
                    type="button"
                    className="quick-card"
                    onClick={() => navigate('/jobs')}
                  >
                    <div className="quick-icon">
                      <Briefcase size={18} strokeWidth={1.8} />
                    </div>
                    <div className="quick-card-body">
                      <h3>Job board</h3>
                      <p>Browse live openings and track status</p>
                    </div>
                    <ArrowRight size={15} className="quick-arrow" />
                  </button>
                </div>
              </section>

              <DashboardWidgets user={user} navigate={navigate} />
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
                  <p className="header-eyebrow">Account</p>
                  <h1>Profile</h1>
                  <p className="header-subtitle">Manage your display name and sign-in details.</p>
                </div>
              </header>

              <section className="panel-section">
                {profileMessage && <p className="success-message">{profileMessage}</p>}
                {error && <p className="error-message">{error}</p>}

                <div className="profile-card">
                  <div className="profile-avatar">
                    {user.name?.charAt(0).toUpperCase()}
                  </div>

                  <div className="profile-details">
                    <div>
                      <label>Full name</label>
                      <p>{user.name}</p>
                    </div>
                    <div>
                      <label>Email address</label>
                      <p>{user.email}</p>
                    </div>
                  </div>
                </div>

                {!isEditingProfile ? (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => {
                      setName(user.name)
                      setError('')
                      setProfileMessage('')
                      setIsEditingProfile(true)
                    }}
                  >
                    Edit name
                  </button>
                ) : (
                  <div className="profile-edit-form">
                    <label>
                      Full name
                      <input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                      />
                    </label>
                    <div className="career-actions">
                      <button
                        type="button"
                        className="primary-btn"
                        onClick={saveProfile}
                        disabled={profileLoading}
                      >
                        {profileLoading ? 'Saving…' : 'Save changes'}
                      </button>
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => setIsEditingProfile(false)}
                      >
                        Cancel
                      </button>
                    </div>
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
                  <p className="header-eyebrow">Planning</p>
                  <h1>Career Guidance</h1>
                  <p className="header-subtitle">
                    Save your background once and generate tailored preparation roadmaps.
                  </p>
                </div>
              </header>

              <section className="panel-section">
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
                    Technical skills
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
                      placeholder="e.g. Backend Engineering, Distributed Systems"
                    />
                  </label>

                  <label>
                    Target role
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
                    className="primary-btn"
                    onClick={generateRoadmap}
                    disabled={roadmapLoading}
                  >
                    {roadmapLoading ? 'Generating roadmap…' : 'Generate roadmap'}
                  </button>

                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={saveCareerProfile}
                    disabled={careerSaving}
                  >
                    {careerSaving ? 'Saving…' : 'Save profile'}
                  </button>

                  <button
                    type="button"
                    className="ghost-btn"
                    onClick={() => loadRoadmapHistory(true)}
                    disabled={historyLoading}
                  >
                    <RefreshCw size={14} className={historyLoading ? 'spin' : ''} />
                    <span>Refresh</span>
                  </button>
                </div>

                {careerMessage && <p className="success-message">{careerMessage}</p>}
                {error && <p className="error-message">{error}</p>}

                {roadmap && (
                  <div className="result-wrapper">
                    <div className="result-toolbar">
                      <span>Generated roadmap</span>
                      <button
                        type="button"
                        className="secondary-btn btn-sm"
                        onClick={() => window.print()}
                      >
                        <Download size={14} />
                        <span>Export PDF</span>
                      </button>
                    </div>
                    <div className="roadmap-result">
                      <ReactMarkdown>{roadmap}</ReactMarkdown>
                    </div>
                  </div>
                )}

                <div className="roadmap-history">
                  <div className="history-header">
                    <h2>Saved roadmaps</h2>
                    <span className="count-pill">{roadmapHistory.length}</span>
                  </div>

                  <div className="roadmap-filters">
                    <div className="search-field">
                      <Search size={15} />
                      <input
                        type="text"
                        placeholder="Filter by target role…"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                      />
                    </div>
                    <select
                      value={sortOrder}
                      onChange={(event) => setSortOrder(event.target.value)}
                    >
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                    </select>
                  </div>

                  {historyLoading && <HistorySkeleton />}
                  {historyError && <p className="error-message">{historyError}</p>}

                  {!historyLoading && filteredRoadmaps.length === 0 && !historyError && (
                    <p className="empty-state">
                      {roadmapHistory.length === 0
                        ? 'No saved roadmaps yet. Generate one above to keep it here.'
                        : 'No roadmaps match your search.'}
                    </p>
                  )}

                  {!historyLoading && filteredRoadmaps.length > 0 && (
                    <div className="history-grid">
                      {filteredRoadmaps.map((item) => (
                        <div className="summary-card" key={item.id}>
                          <div className="summary-card-head">
                            <h3>{item.targetRole}</h3>
                            <span className="meta-date">{formatDate(item.createdAt)}</span>
                          </div>
                          <p className="meta-line">{item.education}</p>

                          <div className="card-actions">
                            <button
                              type="button"
                              className="secondary-btn btn-sm"
                              onClick={() => setRoadmap(item.roadmapText)}
                            >
                              Open
                            </button>
                            <button
                              type="button"
                              className="danger-btn btn-sm"
                              onClick={() => deleteRoadmap(item.id)}
                            >
                              <Trash2 size={13} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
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
                  <p className="header-eyebrow">Resume Review</p>
                  <h1>Resume Analyzer</h1>
                  <p className="header-subtitle">
                    Upload a PDF resume to inspect structure, ATS keywords, and actionable edits.
                  </p>
                </div>
              </header>

              <section className="panel-section">
                <div className="career-form single-col">
                  <label>
                    Target role (optional)
                    <input
                      value={resumeTargetRole}
                      onChange={(event) => setResumeTargetRole(event.target.value)}
                      placeholder="e.g. Java Backend Intern, SDE Intern"
                    />
                  </label>
                </div>

                <label className="resume-upload-box">
                  <Upload size={20} strokeWidth={1.8} />
                  <strong>
                    {resumeFile ? resumeFile.name : 'Click to choose a PDF resume'}
                  </strong>
                  <span>PDF format only</span>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(event) => {
                      setResumeFile(event.target.files?.[0] || null)
                      setResumeError('')
                    }}
                  />
                </label>

                <div className="career-actions">
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={analyzeResume}
                    disabled={resumeLoading}
                  >
                    {resumeLoading ? 'Analyzing resume…' : 'Analyze resume'}
                  </button>
                </div>

                {resumeError && <p className="error-message">{resumeError}</p>}

                {resumeAnalysis && (
                  <div className="result-wrapper">
                    <div className="result-toolbar">
                      <span>Analysis report</span>
                      <button
                        type="button"
                        className="secondary-btn btn-sm"
                        onClick={() => window.print()}
                      >
                        <Download size={14} />
                        <span>Export PDF</span>
                      </button>
                    </div>
                    <div className="roadmap-result">
                      <ReactMarkdown>{resumeAnalysis}</ReactMarkdown>
                    </div>
                  </div>
                )}

                <div className="roadmap-history">
                  <div className="history-header">
                    <h2>Saved analyses</h2>
                    <span className="count-pill">{resumeHistory.length}</span>
                  </div>

                  {resumeHistoryLoading && <HistorySkeleton />}

                  {!resumeHistoryLoading && resumeHistory.length === 0 && (
                    <p className="empty-state">
                      No resume reviews saved yet. Upload a PDF above to run your first check.
                    </p>
                  )}

                  {!resumeHistoryLoading && resumeHistory.length > 0 && (
                    <div className="history-grid">
                      {resumeHistory.map((item) => (
                        <div className="summary-card" key={item.id}>
                          <div className="summary-card-head">
                            <h3>{item.fileName}</h3>
                            <span className="meta-date">{formatDate(item.createdAt)}</span>
                          </div>
                          <p className="meta-line">{item.targetRole || 'General review'}</p>

                          <div className="card-actions">
                            <button
                              type="button"
                              className="secondary-btn btn-sm"
                              onClick={() => setResumeAnalysis(item.analysisText)}
                            >
                              Open
                            </button>
                            <button
                              type="button"
                              className="danger-btn btn-sm"
                              onClick={() => deleteResumeHistory(item.id)}
                            >
                              <Trash2 size={13} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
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
                  <p className="header-eyebrow">Interview Prep</p>
                  <h1>Mock Interview</h1>
                  <p className="header-subtitle">
                    Configure your round and practice conversational follow-ups with a scorecard.
                  </p>
                </div>
              </header>

              <section className="panel-section">
                <div className="career-form three-col">
                  <label>
                    Target role
                    <input
                      value={interviewRole}
                      onChange={(event) => setInterviewRole(event.target.value)}
                      placeholder="e.g. Java Backend Intern"
                    />
                  </label>

                  <label>
                    Round type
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
                    className="primary-btn"
                    onClick={() => {
                      if (!interviewRole.trim()) {
                        setInterviewError('Enter a target job role to begin.')
                        return
                      }
                      setInterviewError('')
                      setInterviewFeedback('')
                      setInterviewActive(true)
                    }}
                    disabled={interviewActive}
                  >
                    <Video size={15} />
                    <span>{interviewActive ? 'Session in progress…' : 'Start live session'}</span>
                  </button>
                </div>

                {interviewError && <p className="error-message">{interviewError}</p>}

                {interviewActive && (
                  <Suspense fallback={<RouteFallback />}>
                    <MockInterviewRoom
                      targetRole={interviewRole}
                      interviewType={interviewType}
                      difficulty={interviewDifficulty}
                      onComplete={async (feedbackText) => {
                        setInterviewFeedback(feedbackText)
                        setInterviewActive(false)
                        sessionStorage.removeItem(DASHBOARD_CACHE_KEY)
                        await loadInterviewHistory(true)
                      }}
                      onCancel={() => setInterviewActive(false)}
                    />
                  </Suspense>
                )}

                {interviewFeedback && (
                  <div className="result-wrapper">
                    <div className="result-toolbar">
                      <span>Interview scorecard</span>
                      <button
                        type="button"
                        className="secondary-btn btn-sm"
                        onClick={() => window.print()}
                      >
                        <Download size={14} />
                        <span>Export PDF</span>
                      </button>
                    </div>
                    <div className="roadmap-result">
                      <ReactMarkdown>{interviewFeedback}</ReactMarkdown>
                    </div>
                  </div>
                )}

                <div className="roadmap-history">
                  <div className="history-header">
                    <h2>Past sessions</h2>
                    <span className="count-pill">{interviewHistory.length}</span>
                  </div>

                  {interviewHistoryLoading && <HistorySkeleton />}

                  {!interviewHistoryLoading && interviewHistory.length === 0 && (
                    <p className="empty-state">
                      No completed interviews yet. Finish a live session to save its scorecard.
                    </p>
                  )}

                  {!interviewHistoryLoading && interviewHistory.length > 0 && (
                    <div className="history-grid">
                      {interviewHistory.map((item) => (
                        <div className="summary-card" key={item.id}>
                          <div className="summary-card-head">
                            <h3>{item.targetRole}</h3>
                            <span className="meta-date">{formatDate(item.createdAt)}</span>
                          </div>
                          <p className="meta-line">
                            {item.interviewType} · {item.difficulty}
                          </p>

                          <div className="card-actions">
                            <button
                              type="button"
                              className="secondary-btn btn-sm"
                              onClick={() => setInterviewFeedback(item.feedbackText)}
                            >
                              View scorecard
                            </button>
                            <button
                              type="button"
                              className="danger-btn btn-sm"
                              onClick={() => deleteInterviewHistory(item.id)}
                            >
                              <Trash2 size={13} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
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
                  <p className="header-eyebrow">Opportunities</p>
                  <h1>Jobs</h1>
                  <p className="header-subtitle">
                    Search live listings matched to your profile and track applications.
                  </p>
                </div>
              </header>

              <Suspense fallback={<RouteFallback />}>
                <JobsPage />
              </Suspense>
            </WorkspaceLayout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      <Route
        path="*"
        element={<Navigate to={user ? '/dashboard' : '/login'} replace />}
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