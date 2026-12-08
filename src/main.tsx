import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AuthGate from './auth/AuthGate'
import App from './App'
import { applyTheme } from './core/theme'
import './styles.css'

applyTheme()
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthGate>{() => <App />}</AuthGate>
  </StrictMode>
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}) })
}
