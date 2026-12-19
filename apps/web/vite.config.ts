import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
const previewPolicy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-src http://localhost:4174; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    hmr: false,
    proxy: { '/api': { target: 'http://127.0.0.1:5180', changeOrigin: true } },
  },
  preview: { port: 4173, strictPort: true, headers: { 'Content-Security-Policy': previewPolicy } },
  build: { sourcemap: false },
});
