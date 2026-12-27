import type {Plugin} from 'vite';
import type {AnalyticsConfig} from '../../apps/web/src/infrastructure/analytics/analytics-config.ts';

export function cspOrigin(value: string | undefined, name: string): string {
    if (!value) return "'none'";
    if (!/^https?:\/\/(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::[0-9]+)?$/.test(value)
        || new URL(value).origin !== value) {
        throw new Error(`${name} must be a canonical HTTP(S) origin without a trailing slash.`);
    }
    return value;
}

/**
 * Google sign-in and the cloud copy of the progress (ADR-010).
 * src/RDLearn.Api/Program.cs sends the same policy; vite-headers.test.mjs compares them.
 */
const firebaseSources = {
    script: 'https://apis.google.com',
    connect:
        'https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com',
    frame: 'https://rdlearn-f57a1.firebaseapp.com',
};

export function webSecurityHeaders(
    runnerOrigin: string,
    analytics: AnalyticsConfig | null = null,
): Record<string, string> {
    const script = analytics ? ` ${analytics.scriptUrl}` : '';
    const collect = analytics ? ` ${analytics.collectUrl}` : '';
    return {
        'Content-Security-Policy': `default-src 'self'; script-src 'self' ${firebaseSources.script}${script}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' ${firebaseSources.connect}${collect}; frame-src ${[runnerOrigin, firebaseSources.frame].filter(source => source !== "'none'").join(' ')}; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`,
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'X-Frame-Options': 'DENY',
    };
}

export function runnerSecurityHeaders(appOrigin: string): Record<string, string> {
    return {
        'Content-Security-Policy': `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors ${appOrigin}`,
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
    };
}

/** `immutable` lists paths whose content never changes under the same address. */
export function pagesHeaders(headers: Record<string, string>, immutable: string[] = []): Plugin {
    return {
        name: 'rdlearn-pages-headers',
        apply: 'build',
        generateBundle() {
            const rules = Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`);
            this.emitFile({
                type: 'asset',
                fileName: '_headers',
                source: [
                    '/*',
                    ...rules,
                    ...immutable.flatMap(path => [path, '  Cache-Control: public, max-age=31536000, immutable']),
                    '',
                ].join('\n'),
            });
        },
    };
}
