// Builds and runs the C++ and C programs of the courses with the compiler of the browser. A build takes most of a second,
// so the lessons are shared between threads.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { test } from 'node:test';
import { Worker } from 'node:worker_threads';
import { prepareToolkit } from '../../packages/cpp-kit/toolkit.ts';
import { listLessons } from './program-verifier.mjs';

const hasCpp = ({ folder }) => /^```(?:cpp|c) run/m.test(readFileSync(new URL(`${folder}lesson.md`, import.meta.url), 'utf8'));

function verify(lessons) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('cpp-verifier.mjs', import.meta.url), { workerData: lessons });
    worker.on('message', resolve).on('error', reject);
  });
}

test('every C++ and C program of the courses works as written', async () => {
  const lessons = listLessons().filter(hasCpp);
  await prepareToolkit();
  const threads = Math.min(4, availableParallelism(), lessons.length);
  const groups = Array.from({ length: threads }, (_, index) => lessons.filter((_, place) => place % threads === index));
  const problems = (await Promise.all(groups.map(verify))).flat();
  assert.deepEqual(problems, []);
});
