import {Agent} from 'node:http';
import {fileURLToPath} from 'node:url';
import react from '@vitejs/plugin-react';
import {defineConfig, loadEnv} from 'vite';
import {parseAnalyticsConfig} from './src/infrastructure/analytics/analytics-config.ts';
import {cspOrigin, pagesHeaders, webSecurityHeaders} from '../../tools/deployment/vite-headers.ts';
import {thirdPartyLicensesPlugin} from '../../tools/deployment/third-party-licenses.ts';
import {lessonPreviewManifest} from '../../tools/content/preview-manifest.ts';

export default defineConfig(({mode}) => {
    const env = loadEnv(mode, process.cwd());
    const runnerOrigin = cspOrigin(env.VITE_RUNNER_ORIGIN, 'VITE_RUNNER_ORIGIN');
    const siteOrigin = env.VITE_SITE_URL || 'https://rdlearn.pages.dev';
    const analytics = parseAnalyticsConfig(env.VITE_ANALYTICS_SRC, env.VITE_ANALYTICS_ID);
    const headers = webSecurityHeaders(runnerOrigin, analytics);

    return {
        plugins: [react(), pagesHeaders(headers), lessonPreviewManifest(siteOrigin), thirdPartyLicensesPlugin()],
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
            // Node 24.15 on Windows can crash while opening a connection, so the proxy keeps a few open.
            proxy: {'/api': {target: 'http://127.0.0.1:5180', changeOrigin: true, agent: new Agent({keepAlive: true, maxSockets: 16})}},
        },
        preview: {port: 4173, strictPort: true, headers},
        build: {sourcemap: false},
    };
});
