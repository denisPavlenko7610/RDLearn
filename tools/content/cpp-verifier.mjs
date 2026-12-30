// One thread of cpp.test.mjs: checks its lessons and answers with the problems it found.
import { parentPort, workerData } from 'node:worker_threads';
import { createCpp } from '../../apps/runner/src/workers/cpp.ts';
import { openToolkit } from '../../packages/cpp-kit/toolkit.ts';
import { createVerifier } from './program-verifier.mjs';

const compiler = await openToolkit();
const run = (dialect) => {
  const execute = createCpp(compiler, dialect);
  return (source, { stdin }) => execute(source, stdin);
};
const { verifyCourseLesson } = createVerifier({ cpp: run('cpp'), c: run('c') });

const problems = [];
for (const lesson of workerData) {
  try {
    await verifyCourseLesson(lesson);
  } catch (error) {
    problems.push(error.message);
  }
}
parentPort.postMessage(problems);
