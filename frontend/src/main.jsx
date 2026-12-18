import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import PlayoffPreview from './components/PlayoffPreview.jsx'

const isPlayoffPreview = import.meta.env.DEV
  && new URLSearchParams(window.location.search).get('preview') === 'playoff'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isPlayoffPreview ? <PlayoffPreview /> : <App />}
  </StrictMode>,
)
