import { useEffect, useState } from 'react'

const KEY = 'step_theme'

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // ignore storage errors
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function ThemeToggle({ inline = false }) {
  const [theme, setTheme] = useState(getInitialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(KEY, theme)
    } catch {
      // ignore storage errors
    }
  }, [theme])

  const containerStyle = inline
    ? {
        position: 'static',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.35rem',
        padding: 0,
        marginLeft: 'auto',
        background: 'transparent',
        border: 'none',
      }
    : {
        position: 'fixed',
        bottom: '1.5rem',
        left: '1.5rem',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.4rem',
        padding: '0.4rem',
        borderRadius: '8px',
        background: 'var(--surface-glass)',
        border: '1px solid var(--surface-border)',
        zIndex: 50,
      }

  return (
    <div role="group" aria-label="Color theme switcher" style={containerStyle}>
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-label="Switch to light mode"
        aria-pressed={theme === 'light'}
        title="Light mode"
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '9999px',
          border: 'none',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
          background: theme === 'light' ? 'var(--btn-primary-bg)' : 'transparent',
          color: theme === 'light' ? '#ffffff' : 'var(--page-text-muted)',
        }}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      </button>

      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-label="Switch to dark mode"
        aria-pressed={theme === 'dark'}
        title="Dark mode"
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '9999px',
          border: 'none',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
          background: theme === 'dark' ? 'var(--btn-primary-bg)' : 'transparent',
          color: theme === 'dark' ? '#ffffff' : 'var(--page-text-muted)',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      </button>
    </div>
  )
}