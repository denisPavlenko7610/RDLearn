// Runs a web application of a lesson in Python: shared by the worker of the browser and the checks in Node.js.
import type {PyodideInterface} from 'pyodide';
import type {PythonResult} from '../../apps/runner/src/workers/python-result.ts';
import {createArchives, type LoadArchive} from './archives.ts';
import {findGroups} from './groups.ts';

interface Proxy {
    toJs(options: object): PythonResult;
    destroy(): void;
}

/** `harness` is the text of python-harness.py, `server` of lesson_server.py. `load` brings an archive with packages. */
export function createWebPython(
    pyodide: PyodideInterface,
    {harness, server, limits}: {harness: string; server: string; limits: {max_length: number; max_lines: number}},
    load: LoadArchive,
) {
    const archives = createArchives(pyodide, load);
    const globals = pyodide.toPy(limits);
    pyodide.runPython(harness, {globals});
    pyodide.FS.writeFile(`${archives.folder}/lesson_server.py`, server);
    let isPrepared = false;

    return {
        /** Brings FastAPI before the first run: the longest wait of a lesson. */
        async prepare(): Promise<void> {
            await archives.add('web');
            if (isPrepared) return;
            isPrepared = true;
            pyodide.runPython('import lesson_server; lesson_server.prepare(); import fastapi, pydantic', {globals});
        },
        async run(source: string, requests: string): Promise<PythonResult> {
            await this.prepare();
            await Promise.all(findGroups(source).map(archives.add));
            const proxy: Proxy = globals.get('run_web_program')(source, requests);
            const result = proxy.toJs({dict_converter: Object.fromEntries});
            proxy.destroy();
            return result;
        },
    };
}
