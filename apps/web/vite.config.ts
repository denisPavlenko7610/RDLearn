import react from '@vitejs/plugin-react';
import {defineConfig, loadEnv} from 'vite';
import {cspOrigin, pagesHeaders} from '../../tools/deployment/vite-headers.ts';
import {lessonPreviewManifest} from '../../tools/content/preview-manifest.ts';

export default defineConfig(({mode}) => {
    const runnerOrigin = cspOrigin(loadEnv(mode, process.cwd()).VITE_RUNNER_ORIGIN, 'VITE_RUNNER_ORIGIN');
    const headers = {
        'Content-Security-Policy': `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-src ${runnerOrigin}; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`,
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'X-Frame-Options': 'DENY',
    };

    return {
        plugins: [react(), pagesHeaders(headers), lessonPreviewManifest()],
        server: {
            port: 5173,
            strictPort: true,
            hmr: false,
            proxy: {'/api': {target: 'http://127.0.0.1:5180', changeOrigin: true}},
        },
        preview: {port: 4173, strictPort: true, headers},
        build: {sourcemap: false},
    };
});
