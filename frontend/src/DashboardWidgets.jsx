import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, Circle } from 'lucide-react'

const CACHE_KEY = 'careerpilot_dashboard_cache'
const CACHE_TTL_MS = 5 * 60 * 1000

const EMPTY_STATS = {
  roadmaps: 0,
  resumes: 0,
  interviews: 0,
  jobs: 0,
  latestRoadmap: null,
}

function readCachedStats() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.data || Date.now() - parsed.savedAt > CACHE_TTL_MS) return null
    return parsed.data
  } catch {
    return null
  }
}

export default function DashboardWidgets({ user, navigate }) {
  const [stats, setStats] = useState(() => readCachedStats() || EMPTY_STATS)
  const [loading, setLoading] = useState(() => !readCachedStats())

  useEffect(() => {
    if (readCachedStats()) return

    let cancelled = false

    async function loadStats() {
      const token = localStorage.getItem('careerpilot_token')
      const headers = { Authorization: `Bearer ${token}` }

      try {
        const [rRes, resRes, iRes, jRes] = await Promise.all([
          fetch('/api/career/history', { headers }),
          fetch('/api/resume/history', { headers }),
          fetch('/api/interview/history', { headers }),
          fetch('/api/jobs/saved', { headers }),
        ])

        const roadmaps = rRes.ok ? await rRes.json() : []
        const resumes = resRes.ok ? await resRes.json() : []
        const interviews = iRes.ok ? await iRes.json() : []
        const jobs = jRes.ok ? await jRes.json() : []

        const nextStats = {
          roadmaps: roadmaps.length,
          resumes: resumes.length,
          interviews: interviews.length,
          jobs: jobs.length,
          latestRoadmap: roadmaps[0] || null,
        }

        if (cancelled) return
        setStats(nextStats)

        if (rRes.ok && resRes.ok && iRes.ok && jRes.ok) {
          sessionStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ savedAt: Date.now(), data: nextStats })
          )
        }
      } catch {
        // Keep existing state if requests fail transiently
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadStats()
    return () => {
      cancelled = true
    }
  }, [])

  const checks = [
    { label: 'Profile completed', done: Boolean(user?.name) },
    { label: `Career roadmap (${stats.roadmaps})`, done: stats.roadmaps > 0 },
    { label: `Resume review (${stats.resumes})`, done: stats.resumes > 0 },
    { label: `Mock interview (${stats.interviews})`, done: stats.interviews > 0 },
    { label: `Saved jobs (${stats.jobs})`, done: stats.jobs > 0 },
  ]

  const completedCount = checks.filter((c) => c.done).length
  const progressPercent = Math.round((completedCount / checks.length) * 100)

  const ringStyle = {
    background: `conic-gradient(#0070f3 0% ${loading ? 0 : progressPercent}%, #eaeaea ${loading ? 0 : progressPercent}% 100%)`,
  }

  return (
    <section className="dashboard-widgets">
      <div className="widget-card">
        <h3>Preparation progress</h3>
        <div className="progress-widget-body">
          <div className="progress-ring" style={ringStyle}>
            <span>{loading ? '—' : `${progressPercent}%`}</span>
          </div>

          <ul className="progress-checklist">
            {checks.map((item) => (
              <li
                key={item.label}
                className={item.done ? 'done' : ''}
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                {item.done ? (
                  <Check size={14} strokeWidth={2.4} style={{ color: '#0070f3', flexShrink: 0 }} />
                ) : (
                  <Circle size={13} strokeWidth={1.8} style={{ color: '#a3a3a3', flexShrink: 0 }} />
                )}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="widget-card">
        <div className="widget-header">
          <h3>Workspace metrics</h3>
          <button
            type="button"
            className="text-link-btn"
            onClick={() => navigate('/career-guidance')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}
          >
            <span>View roadmaps</span>
            <ArrowUpRight size={13} />
          </button>
        </div>

        <div className="mini-stats-grid">
          <button
            type="button"
            className="mini-stat-box"
            onClick={() => navigate('/career-guidance')}
          >
            <strong>{loading ? '—' : stats.roadmaps}</strong>
            <span>Roadmaps</span>
          </button>
          <button
            type="button"
            className="mini-stat-box"
            onClick={() => navigate('/resume-analyzer')}
          >
            <strong>{loading ? '—' : stats.resumes}</strong>
            <span>Resumes</span>
          </button>
          <button
            type="button"
            className="mini-stat-box"
            onClick={() => navigate('/mock-interview')}
          >
            <strong>{loading ? '—' : stats.interviews}</strong>
            <span>Interviews</span>
          </button>
          <button
            type="button"
            className="mini-stat-box"
            onClick={() => navigate('/jobs')}
          >
            <strong>{loading ? '—' : stats.jobs}</strong>
            <span>Saved jobs</span>
          </button>
        </div>

        <p className="latest-activity-note">
          {stats.latestRoadmap ? (
            <>
              Latest roadmap: <strong>{stats.latestRoadmap.targetRole}</strong>
            </>
          ) : (
            'No roadmap generated yet — start one from Quick actions.'
          )}
        </p>
      </div>
    </section>
  )
}