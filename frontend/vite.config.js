import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [],
      },
    }),
  ],
  build: {
    // Increase the chunk size warning limit
    chunkSizeWarningLimit: 1600,
  },
})
