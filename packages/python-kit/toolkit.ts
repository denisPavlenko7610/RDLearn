// Packs FastAPI, SQLAlchemy, pytest, pandas and Matplotlib for the Python of the browser and gives them to the runner and to the checks.
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname, resolve} from 'node:path';
import {loadPyodide} from 'pyodide';
import type {Plugin} from 'vite';
import {packageGroups, type PackageGroup} from './groups.ts';

const kit = import.meta.dirname;
const store = resolve(kit, '../../obj/python-kit');

interface Wheel {
    file: string;
    url: string;
    sha256: string;
    group: PackageGroup;
}

const readText = (name: string) => readFile(resolve(kit, name), 'utf8');

async function readWheels(): Promise<Wheel[]> {
    return JSON.parse(await readText('wheels.json'));
}

const digest = (data: Uint8Array) => createHash('sha256').update(data).digest('hex');

/** Wheels come from PyPI and Pyodide once and stay in obj/. A file with another content is refused. */
async function download({file, url, sha256}: Wheel): Promise<Uint8Array> {
    const path = resolve(store, 'wheels', file);
    if (existsSync(path)) {
        const data = new Uint8Array(await readFile(path));
        if (digest(data) === sha256) return data;
    }
    for (let attempt = 1; ; attempt++) {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = new Uint8Array(await response.arrayBuffer());
            if (digest(data) !== sha256) throw new Error('another SHA-256');
            await mkdir(dirname(path), {recursive: true});
            const draft = `${path}-${process.pid}`;
            await writeFile(draft, data);
            await rename(draft, path);
            return data;
        } catch (error) {
            if (attempt === 4) throw new Error(`Could not download ${file} from ${new URL(url).host}`, {cause: error});
            await new Promise(done => setTimeout(done, attempt * 2000));
        }
    }
}

export async function kitVersion(): Promise<string> {
    const pyodide = createRequire(import.meta.url).resolve('pyodide/package.json');
    const hash = createHash('sha256').update(JSON.parse(await readFile(pyodide, 'utf8')).version);
    for (const name of ['wheels.json', 'pack.py', 'toolkit.ts']) hash.update(await readText(name));
    return hash.digest('hex').slice(0, 12);
}

let ready: Promise<string> | undefined;

/** Builds one archive for every group of packages and returns their folder. */
export function preparePackages(): Promise<string> {
    ready ??= (async () => {
        const directory = resolve(store, await kitVersion());
        if (existsSync(directory)) return directory;
        const wheels = await readWheels();
        const contents = await Promise.all(wheels.map(download));
        // The same Python compiles the modules, so the browser does not repeat it on every visit.
        const pyodide = await loadPyodide();
        pyodide.runPython(await readText('pack.py'));
        await mkdir(store, {recursive: true});
        const draft = await mkdtemp(`${directory}-`);
        for (const group of packageGroups) {
            const own = wheels.flatMap((wheel, index) => (wheel.group === group ? [contents[index]] : []));
            const packed = pyodide.globals.get('pack')(pyodide.toPy(own), group === 'testing');
            await writeFile(resolve(draft, `${group}.zip`), packed.toJs());
        }
        await rename(draft, directory).catch(() => rm(draft, {recursive: true}));
        return directory;
    })();
    return ready;
}

/** Serves the archives from the runner's own origin. */
export function pythonKit(): Plugin {
    const isArchive = (name?: string) => packageGroups.some(group => name === `${group}.zip`);
    return {
        name: 'rdlearn-python-kit',
        configureServer(server) {
            server.middlewares.use('/python-kit', (request, response, next) => {
                const name = request.url?.split('?')[0].split('/').at(-1);
                if (!isArchive(name)) return next();
                void preparePackages()
                    .then(directory => readFile(resolve(directory, name as string)))
                    .then(file => response.setHeader('Content-Type', 'application/zip').end(file), next);
            });
        },
        async config() {
            return {define: {__PYTHON_KIT_URL__: JSON.stringify(`/python-kit/${await kitVersion()}/`)}};
        },
        async generateBundle() {
            if (this.meta.watchMode) return;
            const directory = await preparePackages();
            for (const group of packageGroups) {
                const source = await readFile(resolve(directory, `${group}.zip`));
                this.emitFile({type: 'asset', fileName: `python-kit/${await kitVersion()}/${group}.zip`, source});
            }
        },
    };
}
