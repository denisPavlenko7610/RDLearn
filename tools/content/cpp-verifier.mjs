// One process of cpp.test.mjs: checks its lessons and answers with the problems it found.
import { once } from 'node:events';
import { createCpp } from '../../apps/runner/src/workers/cpp.ts';
import { openToolkit } from '../../packages/cpp-kit/toolkit.ts';
import { openEngine } from '../../packages/unreal-kit/toolkit.ts';
import { createVerifier } from './program-verifier.mjs';

const compiler = await openToolkit();
const run = (dialect) => {
  const execute = createCpp(compiler, dialect, openEngine);
  return (source, { stdin }) => execute(source, stdin);
};
const { verifyCourseLesson } = createVerifier({ cpp: run('cpp'), c: run('c') });

const [lessons] = await once(process, 'message');
const problems = [];
for (const lesson of lessons) {
  try {
    await verifyCourseLesson(lesson);
  } catch (error) {
    problems.push(error.message);
  }
}
process.send(problems, () => process.disconnect());
