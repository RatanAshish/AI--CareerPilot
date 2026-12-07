import { useEffect, useState } from 'react'

export default function DashboardWidgets({ user, navigate }) {
  const [stats, setStats] = useState({
    roadmaps: 0,
    resumes: 0,
    interviews: 0,
    jobs: 0,
    latestRoadmap: null,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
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

        setStats({
          roadmaps: roadmaps.length,
          resumes: resumes.length,
          interviews: interviews.length,
          jobs: jobs.length,
          latestRoadmap: roadmaps[0] || null,
        })
      } catch {
        // Keep default 0 counts if any fetch fails
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [])

  const checks = [
    { label: 'Profile Completed', done: Boolean(user?.name) },
    { label: `Career Roadmap (${stats.roadmaps})`, done: stats.roadmaps > 0 },
    { label: `Resume Analysis (${stats.resumes})`, done: stats.resumes > 0 },
    { label: `Mock Interviews (${stats.interviews})`, done: stats.interviews > 0 },
    { label: `Saved / Applied Jobs (${stats.jobs})`, done: stats.jobs > 0 },
  ]

  const completedCount = checks.filter((c) => c.done).length
  const progressPercent = Math.round((completedCount / checks.length) * 100)

  const ringStyle = {
    background: `conic-gradient(#22c55e 0% ${progressPercent}%, #e2e8f0 ${progressPercent}% 100%)`,
  }

  return (
    <section className="dashboard-widgets">
      <div className="widget-card">
        <h3>Your Career Progress</h3>
        <div className="progress-widget-body">
          <div className="progress-ring" style={ringStyle}>
            <span>{loading ? '...' : `${progressPercent}%`}</span>
          </div>

          <ul className="progress-checklist">
            {checks.map((item) => (
              <li key={item.label} className={item.done ? 'done' : ''}>
                {item.done ? '✅' : '○'} {item.label}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="widget-card">
        <div className="widget-header">
          <h3>Live Activity Summary</h3>
          <button
            type="button"
            className="text-link-btn"
            onClick={() => navigate('/career-guidance')}
          >
            Open Roadmap →
          </button>
        </div>

        <div className="mini-stats-grid">
          <div className="mini-stat-box" onClick={() => navigate('/career-guidance')}>
            <strong>{stats.roadmaps}</strong>
            <span>Roadmaps</span>
          </div>
          <div className="mini-stat-box" onClick={() => navigate('/resume-analyzer')}>
            <strong>{stats.resumes}</strong>
            <span>Resumes</span>
          </div>
          <div className="mini-stat-box" onClick={() => navigate('/mock-interview')}>
            <strong>{stats.interviews}</strong>
            <span>Interviews</span>
          </div>
          <div className="mini-stat-box" onClick={() => navigate('/jobs')}>
            <strong>{stats.jobs}</strong>
            <span>Saved Jobs</span>
          </div>
        </div>

        {stats.latestRoadmap && (
          <p className="latest-activity-note">
            Latest Roadmap: <strong>{stats.latestRoadmap.targetRole}</strong>
          </p>
        )}
      </div>
    </section>
  )
}