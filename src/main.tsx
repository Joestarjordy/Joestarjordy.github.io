import { StrictMode, useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import Intro from './components/Intro'
import './index.css'

export type Theme = 'dark' | 'light'

const THEME_STORAGE_KEY = 'portfolio-theme'

function getInitialTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Ignore storage access errors in private browsing modes.
  }
  return 'dark'
}

function applyThemeToDocument(theme: Theme) {
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', theme === 'light' ? '#f4f5f0' : '#07080a')
  }
}

const initialTheme = getInitialTheme()
applyThemeToDocument(initialTheme)

if ('scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual'
}
if (window.location.hash) {
  window.history.replaceState(null, '', window.location.pathname + window.location.search)
}
window.scrollTo({ top: 0, left: 0, behavior: 'instant' })

function Root() {
  const [introDone, setIntroDone] = useState(false)
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const done = useCallback(() => setIntroDone(true), [])
  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  useEffect(() => {
    applyThemeToDocument(theme)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Ignore storage write errors.
    }
  }, [theme])

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [])

  return (
    <>
      <App theme={theme} onToggleTheme={toggleTheme} introActive={!introDone} />
      {!introDone && <Intro onDone={done} theme={theme} />}
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
