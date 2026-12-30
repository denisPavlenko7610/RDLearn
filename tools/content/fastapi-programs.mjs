// Runs the programs of the FastAPI lessons in the same Python as the browser does.
import { readFile } from 'node:fs/promises';
import { loadPyodide } from 'pyodide';
import { maxProducedLength, maxProducedLines } from '../../apps/runner/src/workers/output-cap.ts';
import { toExecution } from '../../apps/runner/src/workers/python-result.ts';
import { createWebPython } from '../../packages/python-kit/run.ts';
import { preparePackages } from '../../packages/python-kit/toolkit.ts';

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

/** Returns `(source, {requests}) => Execution`. */
export async function createFastApi() {
  const directory = await preparePackages();
  const python = createWebPython(await loadPyodide(), {
    harness: await read('apps/runner/src/workers/python-harness.py'),
    server: await read('packages/python-kit/lesson_server.py'),
    limits: { max_length: maxProducedLength, max_lines: maxProducedLines },
  }, async (group) => new Uint8Array(await readFile(`${directory}/${group}.zip`)));
  return async (source, { requests = '' }) => toExecution(await python.run(source, requests));
}
