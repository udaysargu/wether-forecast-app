import React, { useEffect, useState } from 'react'
import useLocalStorage from './hooks/useLocalStorage'
import { pickNoonForecast, formatTemp } from './utils'
import './style.css'

const API_BASE = 'https://api.openweathermap.org/data/2.5'

export default function App() {
  // theme
  const [dark, setDark] = useLocalStorage('wp.theme.dark', false)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', !!dark)
  }, [dark])

  // units
  const [units, setUnits] = useLocalStorage('wp.units', 'metric') // 'metric' | 'imperial'

  // search history
  const [history, setHistory] = useLocalStorage('wp.history', []) // array of city strings

  // query + data
  const [query, setQuery] = useState('')
  const [city, setCity] = useState(null)
  const [current, setCurrent] = useState(null)
  const [forecast, setForecast] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const unitLabel = units === 'metric' ? '°C' : '°F'
  const speedLabel = units === 'metric' ? 'm/s' : 'mph'

  async function fetchByCity(name) {
    setError(''); setLoading(true)
    try {
    const key = import.meta.env.VITE_OPENWEATHER_API_KEY

    if (!key) throw new Error('Missing API key. See README to set VITE_OPENWEATHER_API_KEY.')
    const currentRes = await fetch(`${API_BASE}/weather?q=${encodeURIComponent(name)}&appid=${key}&units=${units}`)
      if (!currentRes.ok) throw new Error('City not found')
      const currentJson = await currentRes.json()
      const { coord } = currentJson
      const forecastRes = await fetch(`${API_BASE}/forecast?lat=${coord.lat}&lon=${coord.lon}&appid=${key}&units=${units}`)
      const forecastJson = await forecastRes.json()
      setCity(currentJson.name + (currentJson.sys?.country ? ', ' + currentJson.sys.country : ''))
      setCurrent(currentJson)
      setForecast(pickNoonForecast(forecastJson.list || []))
      setHistory(prev => {
        const arr = [currentJson.name, ...prev.filter(c => c.toLowerCase() !== currentJson.name.toLowerCase())]
        return arr.slice(0, 8)
      })
    } catch (e) {
      setError(e.message || 'Failed to fetch weather')
    } finally {
      setLoading(false)
    }
  }

  async function fetchByGeolocation() {
    setError('')
    if (!('geolocation' in navigator)) {
      setError('Geolocation is not supported in this browser.')
      return
    }
    setLoading(true)
    try {
      const pos = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000 })
      })
      const { latitude, longitude } = pos.coords
      const key = import.meta.env.VITE_OPENWEATHER_API_KEY
      if (!key) throw new Error('Missing API key. See README to set VITE_OPENWEATHER_API_KEY.')
      const currentRes = await fetch(`${API_BASE}/weather?lat=${latitude}&lon=${longitude}&appid=${key}&units=${units}`)
      const currentJson = await currentRes.json()
      const forecastRes = await fetch(`${API_BASE}/forecast?lat=${latitude}&lon=${longitude}&appid=${key}&units=${units}`)
      const forecastJson = await forecastRes.json()
      setCity(currentJson.name + (currentJson.sys?.country ? ', ' + currentJson.sys.country : ''))
      setCurrent(currentJson)
      setForecast(pickNoonForecast(forecastJson.list || []))
    } catch (e) {
      setError(e.message || 'Failed to fetch geolocation weather')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // refetch if units change and we have a city
    if (city) fetchByCity(city)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [units])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (query.trim()) fetchByCity(query.trim())
  }

  return (
    <div className="container">
      <header className="header">
        <div className="brand" title="Weather Perfect">
          <svg viewBox="0 0 24 24" fill="none"><path d="M6 14a6 6 0 1 1 10.39 4.2A5 5 0 0 1 17 23H7a5 5 0 0 1-1-9.87z" fill="currentColor"/><circle cx="19" cy="5" r="3" fill="currentColor"/></svg>
          <span>Weather Perfect</span>
        </div>
        <div className="controls">
          <button className="toggle" onClick={() => setDark(d => !d)} aria-label="Toggle dark mode">
            {dark ? '☾ Dark' : '☀ Light'}
          </button>
          <button className="toggle" onClick={() => setUnits(u => u === 'metric' ? 'imperial' : 'metric')} aria-label="Toggle units">
            {units === 'metric' ? '°C / °F' : '°F / °C'}
          </button>
          <button onClick={fetchByGeolocation} title="Use my location">📍 Use Location</button>
        </div>
      </header>

      <main className="grid" role="main">
        <section className="card">
          <form onSubmit={handleSubmit} className="row" role="search" aria-label="Search city">
            <input
              value={query}
              onChange={(e)=>setQuery(e.target.value)}
              placeholder="Search city (e.g., Hyderabad)"
              aria-label="City name"
            />
            <button className="primary" type="submit">Search</button>
          </form>

          {error && <div className="empty" role="alert">⚠ {error}</div>}

          {!current && !loading && (
            <div className="empty">Start by searching a city or using your location.</div>
          )}

          {loading && <div className="empty">Loading…</div>}

          {current && !loading && (
            <div style={{marginTop: 12}}>
              <div className="weather-now card">
                <img
                  alt={current.weather?.[0]?.description || 'weather icon'}
                  src={`https://openweathermap.org/img/wn/${current.weather?.[0]?.icon || '01d'}@2x.png`}
                  width="96" height="96"
                />
                <div>
                  <h2 className="title" style={{margin:0}}>{city}</h2>
                  <div className="row muted">
                    <span>{current.weather?.[0]?.main}</span>
                    <span>•</span>
                    <span>{current.weather?.[0]?.description}</span>
                  </div>
                  <div className="temp">{formatTemp(current.main?.temp)}{unitLabel}</div>
                  <div className="kpis">
                    <div className="kpi"><div className="muted">Humidity</div><div>{current.main?.humidity}%</div></div>
                    <div className="kpi"><div className="muted">Wind</div><div>{Math.round(current.wind?.speed)} {speedLabel}</div></div>
                    <div className="kpi"><div className="muted">Feels like</div><div>{formatTemp(current.main?.feels_like)}{unitLabel}</div></div>
                  </div>
                </div>
              </div>

              <div className="card" style={{marginTop: 12}}>
                <h3 className="title">5‑Day Forecast</h3>
                <div className="forecast">
                  {forecast.map((f, i) => (
                    <div key={i} className="day">
                      <div className="muted">{new Date(f.dt*1000).toLocaleDateString(undefined, { weekday: 'short', day:'numeric', month:'short' })}</div>
                      <img alt={f.weather?.[0]?.description || 'icon'} src={`https://openweathermap.org/img/wn/${f.weather?.[0]?.icon}@2x.png`} width="64" height="64" />
                      <div style={{fontSize:18, fontWeight:800}}>{formatTemp(f.main?.temp)}{unitLabel}</div>
                      <div className="muted" style={{textTransform:'capitalize'}}>{f.weather?.[0]?.description}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        <aside className="card">
          <h3 className="title">Search History</h3>
          {history.length === 0 ? (
            <div className="empty">No searches yet.</div>
          ) : (
            <div className="history">
              {history.map((h, idx) => (
                <button key={idx} className="chip" onClick={() => fetchByCity(h)}>{h}</button>
              ))}
            </div>
          )}
          <div className="row" style={{marginTop: 12}}>
            <button onClick={() => setHistory([])}>Clear</button>
          </div>

          <div style={{marginTop: 18}} className="muted">
            Tips:
            <ul>
              <li>Toggle dark mode and units using the buttons above.</li>
              <li>Click any history chip to load that city's weather.</li>
            </ul>
          </div>
        </aside>
      </main>

      <footer style={{marginTop: 20}} className="muted">
        Data: OpenWeatherMap • Built with React + Vite
      </footer>
    </div>
  )
}