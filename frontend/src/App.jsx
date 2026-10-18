import { useEffect, useState } from 'react'

function App() {
  const [health, setHealth] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/health')
      .then((response) => {
        if (!response.ok) {
          throw new Error('Backend replied with status ' + response.status)
        }
        return response.json()
      })
      .then((data) => setHealth(data))
      .catch((err) => setError(err.message))
  }, [])

  return (
    <main style={{ maxWidth: 480, margin: '4rem auto', textAlign: 'center' }}>
      <h1>AI CareerPilot</h1>
      <h2>Backend status</h2>
      {health && (
        <p>
          {health.service}: <strong>{health.status}</strong>
        </p>
      )}
      {error && <p>Cannot reach the backend: {error}</p>}
      {!health && !error && <p>Checking...</p>}
    </main>
  )
}

export default App