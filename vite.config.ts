import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // LIFF_ID is public and is read by both the browser build and api/push.js.
  envPrefix: ['VITE_', 'LIFF_ID'],
})
