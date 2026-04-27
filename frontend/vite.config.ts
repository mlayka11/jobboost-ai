import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true, // bind to 0.0.0.0 so Docker exposes the port correctly
    proxy: {
      '/api': {
        // Works for local `npm run dev`; Docker dev uses VITE_API_URL directly
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
