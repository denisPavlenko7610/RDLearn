// Collects the license texts that must travel with the published site into one file (CF-2427).
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import type {Plugin} from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
export const licensesFile = 'third-party-licenses.txt';

/** Shipped parts that are not npm packages or whose package leaves the texts out; files are in licenses/. */
export const components: readonly (readonly [title: string, file: string])[] = [
    ['.NET runtime (MIT)', 'dotnet-runtime.txt'],
    ['.NET runtime third-party notices', 'dotnet-runtime-third-party.txt'],
    ['ICU data (Unicode License)', 'icu.txt'],
    ['Roslyn (MIT)', 'roslyn.txt'],
    ['Roslyn third-party notices', 'roslyn-third-party.txt'],
    ['ASP.NET Core (MIT)', 'aspnetcore.txt'],
    ['Entity Framework Core (MIT)', 'dotnet-runtime.txt'],
    ['SQLitePCLRaw (Apache 2.0)', 'apache-2.0.txt'],
    ['Microsoft.OpenApi (MIT)', 'microsoft-openapi.txt'],
    ['Pyodide (MPL 2.0)', 'pyodide.txt'],
    ['FastAPI, Pydantic, SQLAlchemy, pytest and other Python packages', 'python-packages.txt'],
    ['Lua (MIT)', 'lua.txt'],
    ['Luau (MIT)', 'luau.txt'],
    ['CPython (PSF License)', 'cpython.txt'],
    ['Software incorporated into CPython', 'cpython-incorporated.rst'],
    ['LLVM: Clang, LLD, libc++, libc++abi, libunwind (Apache 2.0 with LLVM exceptions)', 'llvm.txt'],
    ['wasi-libc, the C library of C and C++ programs (Apache 2.0 with LLVM exceptions, MIT)', 'wasi-libc.txt'],
    ['Visual Studio Code Codicons, icons inside Monaco Editor (CC BY 4.0)', 'vscode-codicons.txt'],
];

/** For packages published without a license file. */
const sharedTexts: Record<string, string> = {'Apache-2.0': 'apache-2.0.txt', 'MPL-2.0': 'pyodide.txt', ISC: 'isc-yowasp.txt'};

export interface Package {
    name: string;
    version: string;
    license: string;
    directory: string;
}

/** Every production dependency of the lockfile, once per name and version. */
export function productionPackages(base = root): Package[] {
    const lock = JSON.parse(readFileSync(path.join(base, 'package-lock.json'), 'utf8')) as {
        packages: Record<string, { version: string; license?: string; dev?: boolean; link?: boolean }>;
    };
    const found = new Map<string, Package>();
    for (const [location, entry] of Object.entries(lock.packages)) {
        if (!location.includes('node_modules/') || entry.dev || entry.link) continue;
        const name = location.slice(location.lastIndexOf('node_modules/') + 'node_modules/'.length);
        found.set(`${name}@${entry.version}`, {
            name,
            version: entry.version,
            license: entry.license ?? '',
            directory: path.join(base, location),
        });
    }
    return [...found.values()].sort((a, b) => `${a.name}@${a.version}`.localeCompare(`${b.name}@${b.version}`, 'en'));
}

const read = (file: string) => readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();

export function packageTexts(item: Package, base = root): string[] {
    const own = readdirSync(item.directory, {withFileTypes: true})
        .filter(entry => entry.isFile() && /^(licen[cs]e|notice|copying|third.?party)/i.test(entry.name))
        .map(entry => read(path.join(item.directory, entry.name)));
    if (own.length > 0) return own;

    const shared = sharedTexts[item.license];
    if (!shared) throw new Error(`No license text for ${item.name} ${item.version} (${item.license || 'unknown'}).`);
    return [read(path.join(base, 'licenses', shared))];
}

export function thirdPartyLicenses(base = root): string {
    const section = (title: string, texts: string[]) => [`${'='.repeat(78)}\n${title}\n${'='.repeat(78)}`, ...texts];
    const notice = path.join(base, 'NOTICE');
    return [
        ...section('RDLearn third-party notices', existsSync(notice) ? [read(notice)] : []),
        ...productionPackages(base).flatMap(item =>
            section(`${item.name} ${item.version} (${item.license})`, packageTexts(item, base))),
        ...components.flatMap(([title, file]) => section(title, [read(path.join(base, 'licenses', file))])),
    ].join('\n\n') + '\n';
}

export function thirdPartyLicensesPlugin(): Plugin {
    return {
        name: 'rdlearn-third-party-licenses',
        configureServer(server) {
            server.middlewares.use(`/${licensesFile}`, (_request, response) => {
                response.setHeader('Content-Type', 'text/plain; charset=utf-8');
                response.end(thirdPartyLicenses());
            });
        },
        generateBundle() {
            this.emitFile({type: 'asset', fileName: licensesFile, source: thirdPartyLicenses()});
        },
    };
}