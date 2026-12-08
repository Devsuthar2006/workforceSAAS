import { useEffect, useState } from 'react'
import './App.css'

interface HealthComponent {
  status: string
  details?: Record<string, unknown>
}

interface ActuatorHealthResponse {
  status: string
  components?: {
    db?: HealthComponent
    [key: string]: HealthComponent | undefined
  }
}

type ConnectionState = 'loading' | 'connected' | 'degraded' | 'error'

function App() {
  const [state, setState] = useState<ConnectionState>('loading')
  const [health, setHealth] = useState<ActuatorHealthResponse | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [lastChecked, setLastChecked] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    fetch('/actuator/health', {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = (await response.json()) as ActuatorHealthResponse
        if (!active) return
        setHealth(body)
        setErrorMessage(null)
        setLastChecked(new Date().toLocaleTimeString())
        setState(response.ok && body.status === 'UP' ? 'connected' : 'degraded')
      })
      .catch((err: unknown) => {
        if (
          !active ||
          (err instanceof DOMException && err.name === 'AbortError')
        ) {
          return
        }
        setHealth(null)
        setState('error')
        setLastChecked(new Date().toLocaleTimeString())
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to reach /actuator/health',
        )
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [refreshTick])

  const handleRefresh = () => {
    setState('loading')
    setErrorMessage(null)
    setRefreshTick((tick) => tick + 1)
  }

  const dbComponent = health?.components?.db
  const dbName =
    typeof dbComponent?.details?.database === 'string'
      ? dbComponent.details.database
      : 'PostgreSQL'

  const statusLabel = {
    loading: 'Checking backend...',
    connected: 'Backend Connected (UP)',
    degraded: `Backend Degraded (${health?.status ?? 'DOWN'})`,
    error: 'Backend Unreachable',
  }[state]

  return (
    <main className="page">
      <section className="card" aria-live="polite">
        <header className="header">
          <p className="eyebrow">Local Development</p>
          <h1>FurnitureOS</h1>
          <p className="subtitle">
            Multi-tenant SaaS for furniture and interior contractors
          </p>
        </header>

        <div className={`status-panel status-${state}`}>
          <div className="status-row">
            <span className="status-dot" aria-hidden="true" />
            <span className="status-text">{statusLabel}</span>
          </div>

          <dl className="details">
            <div>
              <dt>Health endpoint</dt>
              <dd>
                <code>/actuator/health</code>
              </dd>
            </div>
            <div>
              <dt>Application status</dt>
              <dd>
                {health?.status ?? (state === 'loading' ? '—' : 'UNAVAILABLE')}
              </dd>
            </div>
            <div>
              <dt>Database ({dbName})</dt>
              <dd>
                {dbComponent?.status ??
                  (state === 'loading' ? '—' : 'UNAVAILABLE')}
              </dd>
            </div>
            {lastChecked && (
              <div>
                <dt>Last checked</dt>
                <dd>{lastChecked}</dd>
              </div>
            )}
          </dl>

          {errorMessage && (
            <p className="error-note" role="alert">
              {errorMessage}
            </p>
          )}
        </div>

        <footer className="actions">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={state === 'loading'}
          >
            {state === 'loading' ? 'Checking...' : 'Refresh Status'}
          </button>
        </footer>
      </section>
    </main>
  )
}

export default App
