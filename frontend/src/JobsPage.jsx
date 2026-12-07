import { useEffect, useState } from 'react'

export default function JobsPage() {
  const [activeTab, setActiveTab] = useState('explore')
  const [jobs, setJobs] = useState([])
  const [savedJobs, setSavedJobs] = useState([])
  const [search, setSearch] = useState('')
  const [country, setCountry] = useState('in')
  const [city, setCity] = useState('')
  const [jobType, setJobType] = useState('All')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [selectedJob, setSelectedJob] = useState(null)

  const savedExternalIds = new Set(savedJobs.map((j) => j.externalJobId))

  useEffect(() => {
    loadJobs('', 'in', '', 'All')
    loadSavedJobs()
  }, [])

  async function loadJobs(searchValue, countryValue, cityValue, typeValue) {
    setLoading(true)
    setError('')

    try {
      const token = localStorage.getItem('careerpilot_token')
      const params = new URLSearchParams()
      if (searchValue.trim()) params.append('search', searchValue.trim())
      if (countryValue) params.append('country', countryValue)
      if (cityValue.trim()) params.append('location', cityValue.trim())
      if (typeValue && typeValue !== 'All') params.append('type', typeValue)

      const response = await fetch(`/api/jobs?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        throw new Error('Could not load job listings')
      }

      const data = await response.json()
      setJobs(data)
    } catch (err) {
      setError(err.message || 'Failed to fetch jobs')
    } finally {
      setLoading(false)
    }
  }

  async function loadSavedJobs() {
    try {
      const token = localStorage.getItem('careerpilot_token')
      const response = await fetch('/api/jobs/saved', {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) return
      const data = await response.json()
      setSavedJobs(data)
    } catch {
      // Ignore silent background fetch errors
    }
  }

  async function handleSaveJob(job) {
    setError('')
    setNotice('')

    try {
      const token = localStorage.getItem('careerpilot_token')
      const response = await fetch('/api/jobs/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          externalJobId: job.externalJobId,
          title: job.title,
          company: job.company,
          location: job.location,
          jobType: job.jobType,
          applyUrl: job.applyUrl,
        }),
      })

      if (!response.ok) {
        throw new Error('Could not save job')
      }

      setNotice(`Saved "${job.title}" at ${job.company}`)
      await loadSavedJobs()
    } catch (err) {
      setError(err.message || 'Could not save job')
    }
  }

  async function handleStatusChange(id, newStatus) {
    setError('')
    try {
      const token = localStorage.getItem('careerpilot_token')
      const response = await fetch(`/api/jobs/saved/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) {
        throw new Error('Could not update application status')
      }

      await loadSavedJobs()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDeleteSaved(id) {
    const ok = window.confirm('Remove this job from your saved tracker?')
    if (!ok) return

    try {
      const token = localStorage.getItem('careerpilot_token')
      const response = await fetch(`/api/jobs/saved/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        throw new Error('Could not remove job')
      }

      await loadSavedJobs()
    } catch (err) {
      setError(err.message)
    }
  }

  function handleSearchSubmit(event) {
    event.preventDefault()
    loadJobs(search, country, city, jobType)
  }

  return (
    <section className="dashboard-intro">
      <div className="jobs-header-row">
        <div>
          <h2>Explore Opportunities</h2>
          <p>
            Jobs matched with your Career Profile skills &amp; target role, plus application tracking.
          </p>
        </div>

        <div className="jobs-tabs">
          <button
            type="button"
            className={activeTab === 'explore' ? 'edit-profile-btn' : 'secondary-btn'}
            onClick={() => setActiveTab('explore')}
          >
            Explore Jobs ({jobs.length})
          </button>
          <button
            type="button"
            className={activeTab === 'saved' ? 'edit-profile-btn' : 'secondary-btn'}
            onClick={() => setActiveTab('saved')}
          >
            Saved &amp; Tracker ({savedJobs.length})
          </button>
        </div>
      </div>

      {notice && <p className="success-message">{notice}</p>}
      {error && <p className="error-message">{error}</p>}

      {activeTab === 'explore' && (
        <>
          <form className="roadmap-filters" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              placeholder="Role or skill (e.g. Java, SDE Intern)..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              value={country}
              onChange={(event) => {
                const nextCountry = event.target.value
                setCountry(nextCountry)
                loadJobs(search, nextCountry, city, jobType)
              }}
            >
              <option value="in">🇮🇳 India</option>
              <option value="us">🇺🇸 United States</option>
              <option value="gb">🇬🇧 United Kingdom</option>
              <option value="ca">🇨🇦 Canada</option>
              <option value="de">🇩🇪 Germany</option>
              <option value="au">🇦🇺 Australia</option>
              <option value="sg">🇸🇬 Singapore</option>
              <option value="remote">🌍 Remote Worldwide</option>
            </select>

            {country !== 'remote' && (
              <input
                type="text"
                placeholder="City (e.g. Bengaluru, Pune)..."
                value={city}
                style={{ width: '210px' }}
                onChange={(event) => setCity(event.target.value)}
              />
            )}

            <button type="submit" className="edit-profile-btn">
              Search
            </button>
          </form>

            <select
              value={jobType}
              onChange={(event) => {
                const nextType = event.target.value
                setJobType(nextType)
                loadJobs(search, nextType)
              }}
            >
              <option value="All">All Types</option>
              <option value="Internship">Internship</option>
              <option value="Full-time">Full-time</option>
              <option value="Remote">Remote</option>
            </select>

            <button type="submit" className="edit-profile-btn">
              Search
            </button>
        

          {loading && <p style={{ marginTop: '16px' }}>Loading job opportunities...</p>}

          {!loading && jobs.length === 0 && (
            <p style={{ marginTop: '16px' }}>No matching jobs found. Try a different keyword.</p>
          )}

          <div className="jobs-grid">
            {jobs.map((job) => {
              const alreadySaved = savedExternalIds.has(job.externalJobId)
              return (
                <div className="job-card" key={job.externalJobId}>
                  <div className="job-card-top">
                    <div className="job-company-badge">
                      {job.company?.charAt(0).toUpperCase()}
                    </div>
                    <div className="job-meta">
                      <h3>{job.title}</h3>
                      <p className="job-company-line">
                        {job.company} • {job.location}
                      </p>
                    </div>
                  </div>

                  <div className="job-pills">
                    <span className="job-pill">{job.jobType}</span>
                    {job.recommended && (
                      <span className="job-pill recommended">✨ Recommended</span>
                    )}
                    {job.source && <span className="job-pill subtle">{job.source}</span>}
                  </div>

                  {job.tags && <p className="job-tags">Skills: {job.tags}</p>}

                  <div className="card-actions">
                   <button
                      type="button"
                      className="edit-profile-btn"
                      onClick={() => setSelectedJob(job)}
                    >
                      View Details
                    </button>

                    <button
                      type="button"
                      className="secondary-btn"
                      disabled={alreadySaved}
                      onClick={() => handleSaveJob(job)}
                    >
                      {alreadySaved ? '✓ Saved' : '🔖 Save Job'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {activeTab === 'saved' && (
        <div className="jobs-grid" style={{ marginTop: '20px' }}>
          {savedJobs.length === 0 && (
            <p>No saved jobs yet. Bookmark jobs from Explore Jobs to track your applications!</p>
          )}

          {savedJobs.map((job) => (
            <div className="job-card" key={job.id}>
              <div className="job-card-top">
                <div className="job-company-badge">
                  {job.company?.charAt(0).toUpperCase()}
                </div>
                <div className="job-meta">
                  <h3>{job.title}</h3>
                  <p className="job-company-line">
                    {job.company} • {job.location}
                  </p>
                </div>
              </div>

              <div className="tracker-status-row">
                <label>
                  Application Status:
                  <select
                    value={job.status}
                    onChange={(event) => handleStatusChange(job.id, event.target.value)}
                  >
                    <option value="Saved">Saved</option>
                    <option value="Applied">Applied</option>
                    <option value="Interviewing">Interviewing</option>
                    <option value="Offer">Offer</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </label>
              </div>

              <div className="card-actions">
                <a
                  href={job.applyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="secondary-btn job-link-btn"
                >
                  Open Portal ↗
                </a>

                <button
                  type="button"
                  className="danger-btn"
                  onClick={() => handleDeleteSaved(job.id)}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {selectedJob && (
        <div className="job-modal-overlay" onClick={() => setSelectedJob(null)}>
          <div className="job-modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="job-modal-header">
              <div className="job-card-top">
                <div className="job-company-badge">
                  {selectedJob.company?.charAt(0).toUpperCase()}
                </div>
                <div className="job-meta">
                  <h3>{selectedJob.title}</h3>
                  <p className="job-company-line">
                    {selectedJob.company} • {selectedJob.location}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedJob(null)}
              >
                ✕
              </button>
            </div>

            <div className="job-pills">
              <span className="job-pill">{selectedJob.jobType}</span>
              {selectedJob.salary && (
                <span className="job-pill salary">💰 {selectedJob.salary}</span>
              )}
              {selectedJob.recommended && (
                <span className="job-pill recommended">✨ Recommended</span>
              )}
            </div>

            <div className="job-modal-body">
              <h4>Job Description</h4>
              <p>{selectedJob.description || 'Visit the official career portal for complete role details.'}</p>

              {selectedJob.tags && (
                <>
                  <h4>Required Skills</h4>
                  <p>{selectedJob.tags}</p>
                </>
              )}
            </div>

            <div className="card-actions">
              <a
                href={selectedJob.applyUrl}
                target="_blank"
                rel="noreferrer"
                className="edit-profile-btn job-link-btn"
              >
                Apply on Official Portal ↗
              </a>

              <button
                type="button"
                className="secondary-btn"
                disabled={savedExternalIds.has(selectedJob.externalJobId)}
                onClick={() => handleSaveJob(selectedJob)}
              >
                {savedExternalIds.has(selectedJob.externalJobId) ? '✓ Saved' : '🔖 Save Job'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}