import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { initLiff } from './liff.ts'
import './styles.css'

// LIFF must finish before the app reads the URL, because init restores the deep link.
initLiff().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
