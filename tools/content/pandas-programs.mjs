// Runs the programs of the lessons about data in the same Python as the browser does.
import { readdir, readFile } from 'node:fs/promises';
import { loadPyodide } from 'pyodide';
import { maxProducedLength, maxProducedLines } from '../../apps/runner/src/workers/output-cap.ts';
import { toExecution } from '../../apps/runner/src/workers/python-result.ts';
import { createDataPython } from '../../packages/python-kit/run-data.ts';
import { preparePackages } from '../../packages/python-kit/toolkit.ts';

const place = (path) => new URL(`../../${path}`, import.meta.url);
const read = (path) => readFile(place(path), 'utf8');
const tables = 'packages/python-kit/tables/';

/** Returns `(source, {input}) => Execution`. */
export async function createPandas() {
  const directory = await preparePackages();
  const names = await readdir(place(tables));
  const python = createDataPython(await loadPyodide(), {
    harness: await read('apps/runner/src/workers/python-harness.py'),
    lesson: await read('packages/python-kit/lesson_data.py'),
    charts: await read('packages/python-kit/lesson_charts.py'),
    files: Object.fromEntries(await Promise.all(names.map(async (name) => [name, await read(tables + name)]))),
    limits: { max_length: maxProducedLength, max_lines: maxProducedLines },
  }, async (group) => new Uint8Array(await readFile(`${directory}/${group}.zip`)));
  return async (source) => toExecution(await python.run(source, ''));
}
