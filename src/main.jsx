import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import { i18nReady } from './i18n.jsx'
import './index.css'
import App from './App.jsx'

const render = () => createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <Analytics />
  </StrictMode>,
)

// Wait for the visitor's language so the page never flashes English first.
// A failed locale fetch still renders (i18next falls back to English).
i18nReady.then(render, render)
