import { useEffect, useMemo, useState } from 'react'
import { Bookmark, Check, ExternalLink, Search, X } from 'lucide-react'

const JOBS_CACHE_KEY = 'careerpilot_jobs_cache'
const SAVED_CACHE_KEY = 'careerpilot_saved_jobs_cache'
const DASHBOARD_CACHE_KEY = 'careerpilot_dashboard_cache'
const CACHE_TTL_MS = 5 * 60 * 1000

function readCache(key) {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || Date.now() - parsed.savedAt > CACHE_TTL_MS) return null
    return parsed
  } catch {
    return null
  }
}

function JobsSkeleton() {
  return (
    <div className="skeleton-stack" style={{ marginTop: '16px' }} aria-busy="true">
      {[1, 2, 3, 4].map((n) => (
        <div className="summary-card skeleton-card" key={n}>
          <div className="skeleton-line skeleton-title" />
          <div className="skeleton-line skeleton-medium" />
          <div className="skeleton-line skeleton-short" />
        </div>
      ))}
    </div>
  )
}

export default function JobsPage() {
  const initialJobsCache = readCache(JOBS_CACHE_KEY)
  const initialSavedCache = readCache(SAVED_CACHE_KEY)

  const [activeTab, setActiveTab] = useState('explore')
  const [jobs, setJobs] = useState(() => initialJobsCache?.data || [])
  const [savedJobs, setSavedJobs] = useState(() => initialSavedCache?.data || [])
  const [search, setSearch] = useState(() => initialJobsCache?.query?.search || '')
  const [country, setCountry] = useState(() => initialJobsCache?.query?.country || 'in')
  const [city, setCity] = useState(() => initialJobsCache?.query?.city || '')
  const [jobType, setJobType] = useState(() => initialJobsCache?.query?.jobType || 'All')
  const [loading, setLoading] = useState(() => !initialJobsCache)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [selectedJob, setSelectedJob] = useState(null)

  const savedExternalIds = useMemo(
    () => new Set(savedJobs.map((j) => j.externalJobId)),
    [savedJobs]
  )

  useEffect(() => {
    if (!initialJobsCache) {
      loadJobs(search, country, city, jobType)
    }
    if (!initialSavedCache) {
      loadSavedJobs()
    }
  }, [])

  useEffect(() => {
    if (!selectedJob) return
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSelectedJob(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedJob])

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
      sessionStorage.setItem(
        JOBS_CACHE_KEY,
        JSON.stringify({
          savedAt: Date.now(),
          query: {
            search: searchValue,
            country: countryValue,
            city: cityValue,
            jobType: typeValue,
          },
          data,
        })
      )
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
      sessionStorage.setItem(
        SAVED_CACHE_KEY,
        JSON.stringify({ savedAt: Date.now(), data })
      )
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

      setNotice(`Saved "${job.title}" at ${job.company}.`)
      sessionStorage.removeItem(DASHBOARD_CACHE_KEY)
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
    if (!window.confirm('Remove this job from your saved tracker?')) return

    try {
      const token = localStorage.getItem('careerpilot_token')
      const response = await fetch(`/api/jobs/saved/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        throw new Error('Could not remove job')
      }

      sessionStorage.removeItem(DASHBOARD_CACHE_KEY)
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
          <h2>Explore opportunities</h2>
          <p>
            Listings matched to your Career Profile skills and target role.
          </p>
        </div>

        <div className="jobs-tabs">
          <button
            type="button"
            className={activeTab === 'explore' ? 'primary-btn btn-sm' : 'secondary-btn btn-sm'}
            onClick={() => setActiveTab('explore')}
          >
            Explore ({jobs.length})
          </button>
          <button
            type="button"
            className={activeTab === 'saved' ? 'primary-btn btn-sm' : 'secondary-btn btn-sm'}
            onClick={() => setActiveTab('saved')}
          >
            Saved tracker ({savedJobs.length})
          </button>
        </div>
      </div>

      {notice && <p className="success-message">{notice}</p>}
      {error && <p className="error-message">{error}</p>}

      {activeTab === 'explore' && (
        <>
          <form className="roadmap-filters" onSubmit={handleSearchSubmit}>
            <div className="search-field">
              <Search size={15} />
              <input
                type="text"
                placeholder="Role or skill (e.g. Java, SDE)…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              value={country}
              onChange={(event) => {
                const nextCountry = event.target.value
                setCountry(nextCountry)
                loadJobs(search, nextCountry, city, jobType)
              }}
            >
              <option value="in">India</option>
              <option value="us">United States</option>
              <option value="gb">United Kingdom</option>
              <option value="ca">Canada</option>
              <option value="de">Germany</option>
              <option value="au">Australia</option>
              <option value="sg">Singapore</option>
              <option value="remote">Remote Worldwide</option>
            </select>

            {country !== 'remote' && (
              <input
                type="text"
                placeholder="City (e.g. Bengaluru)…"
                value={city}
                style={{ width: '185px' }}
                onChange={(event) => setCity(event.target.value)}
              />
            )}

            <select
              value={jobType}
              onChange={(event) => {
                const nextType = event.target.value
                setJobType(nextType)
                loadJobs(search, country, city, nextType)
              }}
            >
              <option value="All">All types</option>
              <option value="Internship">Internship</option>
              <option value="Full-time">Full-time</option>
              <option value="Remote">Remote</option>
            </select>

            <button type="submit" className="primary-btn">
              Search
            </button>
          </form>

          {loading && <JobsSkeleton />}

          {!loading && jobs.length === 0 && (
            <p className="empty-state" style={{ marginTop: '16px' }}>
              No matching jobs found. Try a broader keyword or another location.
            </p>
          )}

          {!loading && jobs.length > 0 && (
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
                          {job.company} · {job.location}
                        </p>
                      </div>
                    </div>

                    <div className="job-pills">
                      <span className="job-pill subtle">{job.jobType}</span>
                      {job.recommended && (
                        <span className="job-pill recommended">Recommended</span>
                      )}
                      {job.source && <span className="job-pill subtle">{job.source}</span>}
                    </div>

                    {job.tags && <p className="job-tags">Skills: {job.tags}</p>}

                    <div className="card-actions">
                      <button
                        type="button"
                        className="secondary-btn btn-sm"
                        onClick={() => setSelectedJob(job)}
                      >
                        Details
                      </button>

                      <button
                        type="button"
                        className="secondary-btn btn-sm"
                        disabled={alreadySaved}
                        onClick={() => handleSaveJob(job)}
                      >
                        {alreadySaved ? <Check size={13} /> : <Bookmark size={13} />}
                        <span>{alreadySaved ? 'Saved' : 'Save'}</span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {activeTab === 'saved' && (
        <div className="jobs-grid" style={{ marginTop: '16px' }}>
          {savedJobs.length === 0 && (
            <p className="empty-state" style={{ gridColumn: '1 / -1' }}>
              No saved jobs yet. Bookmark listings from Explore to track your applications.
            </p>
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
                    {job.company} · {job.location}
                  </p>
                </div>
              </div>

              <div className="tracker-status-row">
                <label>
                  Status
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
                  className="secondary-btn btn-sm job-link-btn"
                >
                  <span>Open portal</span>
                  <ExternalLink size={12} />
                </a>

                <button
                  type="button"
                  className="danger-btn btn-sm"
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
                    {selectedJob.company} · {selectedJob.location}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedJob(null)}
                aria-label="Close modal"
              >
                <X size={15} />
              </button>
            </div>

            <div className="job-pills">
              <span className="job-pill subtle">{selectedJob.jobType}</span>
              {selectedJob.salary && (
                <span className="job-pill salary">{selectedJob.salary}</span>
              )}
              {selectedJob.recommended && (
                <span className="job-pill recommended">Recommended</span>
              )}
            </div>

            <div className="job-modal-body">
              <h4>Job description</h4>
              <p>{selectedJob.description || 'Visit the official career portal for complete role details.'}</p>

              {selectedJob.tags && (
                <>
                  <h4>Required skills</h4>
                  <p>{selectedJob.tags}</p>
                </>
              )}
            </div>

            <div className="card-actions">
              <a
                href={selectedJob.applyUrl}
                target="_blank"
                rel="noreferrer"
                className="primary-btn job-link-btn"
              >
                <span>Apply on official portal</span>
                <ExternalLink size={13} />
              </a>

              <button
                type="button"
                className="secondary-btn"
                disabled={savedExternalIds.has(selectedJob.externalJobId)}
                onClick={() => handleSaveJob(selectedJob)}
              >
                {savedExternalIds.has(selectedJob.externalJobId) ? (
                  <Check size={14} />
                ) : (
                  <Bookmark size={14} />
                )}
                <span>{savedExternalIds.has(selectedJob.externalJobId) ? 'Saved' : 'Save job'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}