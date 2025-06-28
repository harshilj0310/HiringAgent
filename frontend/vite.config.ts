import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      // Proxy API requests to FastAPI backend
      '/upload-resume': 'http://localhost:8000',
      '/upload-jd': 'http://localhost:8000',
      '/trigger-matching': 'http://localhost:8000',
      '/send-mails': 'http://localhost:8000',
      '/schedule-interviews': 'http://localhost:8000',
      '/confirm-slot': 'http://localhost:8000',
      '/api': 'http://localhost:8000',
    }
  }
})
