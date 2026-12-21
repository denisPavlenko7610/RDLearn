import {fileURLToPath} from 'node:url';
import react from '@vitejs/plugin-react';
import {defineConfig, loadEnv} from 'vite';
import {cspOrigin, pagesHeaders} from '../../tools/deployment/vite-headers.ts';
import {lessonPreviewManifest} from '../../tools/content/preview-manifest.ts';

export default defineConfig(({mode}) => {
    const env = loadEnv(mode, process.cwd());
    const runnerOrigin = cspOrigin(env.VITE_RUNNER_ORIGIN, 'VITE_RUNNER_ORIGIN');
    const siteOrigin = env.VITE_SITE_URL || 'https://rdlearn.onrender.com';
    const headers = {
        'Content-Security-Policy': `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-src ${runnerOrigin}; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`,
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'X-Frame-Options': 'DENY',
    };

    return {
        plugins: [react(), pagesHeaders(headers), lessonPreviewManifest(siteOrigin)],
        resolve: {
            alias: {
                'monaco-editor/min/vs/editor/editor.main.css': fileURLToPath(
                    new URL('../../node_modules/monaco-editor/min/vs/editor/editor.main.css', import.meta.url),
                ),
            },
        },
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
