// Builds and runs the C++ and C programs of the courses with the compiler of the browser. A build takes about a second,
// so the lessons are shared between processes. Threads would be simpler, but V8 of Node 24 sometimes crashes when several
// of them free WebAssembly code at the same time.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { test } from 'node:test';
import { prepareEngine } from '../../packages/unreal-kit/toolkit.ts';
import { listLessons } from './program-verifier.mjs';

const hasCpp = ({ folder }) => existsSync(new URL(`${folder}cpp.txt`, import.meta.url))
  || /^```(?:cpp|c) run/m.test(readFileSync(new URL(`${folder}lesson.md`, import.meta.url), 'utf8'));

function verify(lessons) {
  return new Promise((resolve, reject) => {
    const verifier = fork(new URL('cpp-verifier.mjs', import.meta.url), {
      execArgv: ['--experimental-wasm-stack-switching'],
    });
    verifier.on('message', resolve).on('error', reject);
    verifier.on('exit', (code, signal) => reject(new Error(`The verifier stopped without an answer: ${signal ?? code}`)));
    verifier.send(lessons);
  });
}

test('every C++ and C program of the courses works as written', async () => {
  const lessons = listLessons().filter(hasCpp);
  await prepareEngine();
  const processes = Math.min(4, availableParallelism(), lessons.length);
  const groups = Array.from({ length: processes }, (_, index) => lessons.filter((_, place) => place % processes === index));
  const problems = (await Promise.all(groups.map(verify))).flat();
  assert.deepEqual(problems, []);
});
