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
      '/upload-resume': 'http://backend:8000',
      '/upload-jd': 'http://backend:8000',
      '/trigger-matching': 'http://backend:8000',
      '/send-mails': 'http://backend:8000',
      '/schedule-interviews': 'http://backend:8000',
      '/api': 'http://backend:8000',
      // Proxy specific job-aspirant API endpoints, not React routes
      '/job-aspirant/available-jobs': 'http://backend:8000',
      '/job-aspirant/apply-specific-job': 'http://backend:8000',
      // Proxy JD file preview endpoint
      '/preview-jd-file': 'http://backend:8000',
      // Proxy resume preview and download endpoints
      '/api/preview-resume': 'http://backend:8000',
      '/api/download-resume': 'http://backend:8000',
    }
  }
})
