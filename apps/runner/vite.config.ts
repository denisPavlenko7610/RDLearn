import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import wasmSharp from '@wasmsharp/vite-plugin';
import wasm from 'vite-plugin-wasm';
const previewPolicy = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors http://127.0.0.1:4173";
export default defineConfig({
  plugins: [wasm(), wasmSharp()],
  resolve: {
    alias: [{ find: 'https://unpkg.com/comlink/dist/esm/comlink.mjs', replacement: resolve(process.cwd(), '../../node_modules/comlink/dist/esm/comlink.mjs') }],
  },
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { port: 5174, strictPort: true },
  preview: { port: 4174, strictPort: true, headers: { 'Content-Security-Policy': previewPolicy } },
  build: { sourcemap: false, target: 'esnext' },
});
