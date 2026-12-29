import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'
import { visualizer } from 'rollup-plugin-visualizer'
import { restaurantNgrokPlugin } from './vite-plugin-ngrok.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      restaurantNgrokPlugin({
        authtoken: env.NGROK_AUTHTOKEN,
        domain: env.NGROK_DOMAIN,
        staffPath: '/staff',
        enabled: mode === 'development' && env.ENABLE_NGROK !== 'false',
      }),
      // Emit bundle-size report only on production builds
      mode === 'production' ? visualizer({
        filename: 'dist/stats.html',
        open: false,
        gzipSize: true,
        brotliSize: true,
      }) : undefined,
    ].filter(Boolean),
    define: {
      __APP_ENV__: JSON.stringify(process.env.NODE_ENV || 'development'),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('react') || id.includes('react-dom') || id.includes('react-router-dom')) {
                return 'vendor-react';
              }
              if (id.includes('@microsoft/signalr')) {
                return 'vendor-signalr';
              }
              return 'vendor';
            }
          },
        },
      },
    },
    css: {
      postcss: './postcss.config.js',
    },
    server: {
      port: 5173,
      host: true,
      allowedHosts: true,
      cors: true,
      // Proxy API calls to avoid CORS when running npm run dev
      // Only active in dev mode — production uses Docker nginx
      proxy: mode === 'development' ? {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          secure: false,
          // Forward ngrok-skip-browser-warning header
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.setHeader('ngrok-skip-browser-warning', 'true');
            });
          },
        },
      } : undefined,
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: [path.resolve(__dirname, './test/setup.ts')],
      coverage: {
        provider: 'v8',
        reporter: ['text', 'json', 'html', 'lcov'],
        reportsDirectory: './coverage',
        include: ['src/**/*.{ts,tsx}'],
        exclude: [
          'src/**/*.test.{ts,tsx}',
          'src/**/*.spec.{ts,tsx}',
          'src/**/__tests__/**',
          'src/**/*.d.ts',
          'test/**',
        ],
      },
    },
  }
})
