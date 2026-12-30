// Runs a web application of a lesson in Python: shared by the worker of the browser and the checks in Node.js.
import type {PyodideInterface} from 'pyodide';
import type {PythonResult} from '../../apps/runner/src/workers/python-result.ts';
import {findGroups, type PackageGroup} from './groups.ts';

interface Proxy {
    toJs(options: object): PythonResult;
    destroy(): void;
}

/** `harness` is the text of python-harness.py, `server` of lesson_server.py. `load` brings an archive with packages. */
export function createWebPython(
    pyodide: PyodideInterface,
    {harness, server, limits}: {harness: string; server: string; limits: {max_length: number; max_lines: number}},
    load: (group: PackageGroup) => Promise<Uint8Array>,
) {
    const packages = pyodide.runPython('import site; site.getsitepackages()[0]') as string;
    const loading = new Map<PackageGroup, Promise<void>>();
    const add = (group: PackageGroup) => {
        const known = loading.get(group);
        if (known) return known;
        const ready = load(group).then(archive => {
            pyodide.unpackArchive(archive, 'zip', {extractDir: packages});
            pyodide.runPython('import importlib; importlib.invalidate_caches()');
        });
        loading.set(group, ready);
        ready.catch(() => loading.delete(group));
        return ready;
    };
    const globals = pyodide.toPy(limits);
    pyodide.runPython(harness, {globals});
    pyodide.FS.writeFile(`${packages}/lesson_server.py`, server);
    let isPrepared = false;

    return {
        /** Brings FastAPI before the first run: the longest wait of a lesson. */
        async prepare(): Promise<void> {
            await add('web');
            if (isPrepared) return;
            isPrepared = true;
            pyodide.runPython('import lesson_server; lesson_server.prepare(); import fastapi, pydantic', {globals});
        },
        async run(source: string, requests: string): Promise<PythonResult> {
            await this.prepare();
            await Promise.all(findGroups(source).map(add));
            const proxy: Proxy = globals.get('run_web_program')(source, requests);
            const result = proxy.toJs({dict_converter: Object.fromEntries});
            proxy.destroy();
            return result;
        },
    };
}
