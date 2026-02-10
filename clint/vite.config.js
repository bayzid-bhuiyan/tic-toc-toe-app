import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // This is the required plugin for Tailwind v4
  ],
  server: {
    port: 5173,
    // Ensures HMR (Hot Module Replacement) works correctly
    watch: {
      usePolling: true,
    },
  },
  resolve: {
    alias: {
      // Allows you to use '@' as a shortcut for the 'src' directory
      "@": "/src",
    },
  },
})