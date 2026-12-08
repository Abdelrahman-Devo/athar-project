import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' → يعمل على أي مسار (GitHub Pages أو نطاق خاص) بدون إعداد إضافي.
export default defineConfig({ base: './', plugins: [react()] })
