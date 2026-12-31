import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'fullcalendar': [
            '@fullcalendar/react',
            '@fullcalendar/daygrid',
            '@fullcalendar/timegrid',
            '@fullcalendar/interaction',
            '@fullcalendar/moment-timezone',
          ],
          'charts': ['chart.js', 'react-chartjs-2'],
          'pdf-export': ['jspdf', 'jspdf-autotable'],
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 3100,
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      'ceal.domain.com',
      '.domain.com',
    ],
    proxy: {
      '/api': {
        target: 'http://localhost:8100',
        changeOrigin: true,
      },
      '/sitemap.xml': {
        target: 'http://localhost:8100',
        changeOrigin: true,
      },
    },
  },
})
