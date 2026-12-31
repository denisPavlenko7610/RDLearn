import {createHash} from 'node:crypto';
import {readdirSync, readFileSync} from 'node:fs';
import {extname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import type {Plugin} from 'vite';

const publishedTo = (name: string) => fileURLToPath(new URL(`../../obj/${name}/wwwroot/_framework/`, import.meta.url));

/** `npm run build:dotnet` publishes both editions of src/RDLearn.Runner.Wasm here. */
export const dotnetEditions = {dotnet: publishedTo('runner-dotnet11'), 'dotnet-web': publishedTo('runner-dotnet11-aspnet')};

const contentTypes: Record<string, string> = {'.js': 'text/javascript', '.wasm': 'application/wasm'};

/** The hash in the address lets the browser keep these files for good and still get an update. */
export function dotnetBase(edition: keyof typeof dotnetEditions, directory = dotnetEditions[edition]): string {
    const hash = createHash('sha256');
    for (const name of readdirSync(directory).sort()) hash.update(name).update(readFileSync(join(directory, name)));
    return `${edition}/${hash.digest('hex').slice(0, 12)}`;
}

/** Serves .NET and Roslyn from the runner's own origin. */
export function dotnetAssets(base: string, directory: string): Plugin {
    return {
        name: `rdlearn-${base.split('/')[0]}`,
        configureServer(server) {
            const names = readdirSync(directory);
            server.middlewares.use(`/${base}`, (request, response, next) => {
                const name = request.url?.slice(1).split('?')[0] ?? '';
                if (!names.includes(name)) return next();
                response.setHeader('Content-Type', contentTypes[extname(name)] ?? 'application/octet-stream');
                response.end(readFileSync(join(directory, name)));
            });
        },
        generateBundle() {
            for (const name of readdirSync(directory)) {
                this.emitFile({type: 'asset', fileName: `${base}/${name}`, source: readFileSync(join(directory, name))});
            }
        },
    };
}
