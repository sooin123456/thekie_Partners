import path from 'node:path'
import dotenv from 'dotenv'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

dotenv.config({ path: path.resolve(__dirname, '.env.partner-hub') })

export default defineConfig({
  root: path.resolve(__dirname, 'app/features/partner-hub'),
  build: {
    outDir: path.resolve(__dirname, 'dist/partner-hub'),
    emptyOutDir: true,
  },
  plugins: [react()],
  test: {
    root: __dirname,
    include: [
      'app/features/partner-hub/src/**/*.test.ts',
      'server/partner-hub/**/*.test.ts',
    ],
  },
})
