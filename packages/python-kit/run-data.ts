// Runs programs with NumPy, pandas and Matplotlib: shared by the worker of the browser and the checks in Node.js.
import type {PyodideInterface} from 'pyodide';
import type {PythonResult} from '../../apps/runner/src/workers/python-result.ts';
import {createArchives, type LoadArchive} from './archives.ts';
import {drawsCharts} from './groups.ts';

interface Proxy {
    toJs(options: object): PythonResult;
    destroy(): void;
}

interface Texts {
    /** python-harness.py */
    harness: string;
    /** lesson_data.py */
    lesson: string;
    /** lesson_charts.py */
    charts: string;
    /** The tables of the lessons by the names of their files. */
    files: Record<string, string>;
    limits: {max_length: number; max_lines: number};
}

export function createDataPython(
    pyodide: PyodideInterface,
    {harness, lesson, charts, files, limits}: Texts,
    load: LoadArchive,
) {
    const archives = createArchives(pyodide, load);
    const globals = pyodide.toPy(limits);
    pyodide.runPython(harness, {globals});
    pyodide.FS.writeFile(`${archives.folder}/lesson_data.py`, lesson);
    pyodide.FS.writeFile(`${archives.folder}/lesson_charts.py`, charts);
    let ready: Promise<void> | undefined;

    return {
        /** Brings NumPy and pandas before the first run: the longest wait of a lesson. */
        prepare(): Promise<void> {
            ready ??= archives.add('data').then(() => {
                pyodide.globals.set('lesson_files', pyodide.toPy(files));
                pyodide.runPython('import lesson_data; lesson_data.prepare(lesson_files)');
            });
            return ready;
        },
        /** Charts are half of the download, so they come when a program needs them or when there is nothing else to do. */
        addCharts: () => archives.add('charts'),
        async run(source: string, stdin: string): Promise<PythonResult> {
            await this.prepare();
            if (drawsCharts(source)) await this.addCharts();
            const proxy: Proxy = globals.get('run_data_program')(source, stdin);
            const result = proxy.toJs({dict_converter: Object.fromEntries});
            proxy.destroy();
            return result;
        },
    };
}
