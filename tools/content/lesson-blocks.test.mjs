import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findLessonProblems, readExamples } from './lesson-blocks.mjs';

const quiz = '```quiz\nЧто выведет `1 + 1`?\n- [ ] 11\n- [x] 2\n> Это числа.\n```\n';
const example = '```csharp run\nConsole.WriteLine(1);\n```\n\n```text output\n1\n```\n';
const lesson = `# Урок\n\n## Архив Горизонта\n\nСигнал.\n\n${example}\n${quiz}`;

test('accepts a lesson that follows the standard', () => {
  assert.deepEqual(findLessonProblems(lesson, 'review'), []);
});

test('reviewed lessons need a story, an example and a quiz; drafts do not', () => {
  assert.equal(findLessonProblems('# Урок\n\nТекст.\n', 'review').length, 3);
  assert.deepEqual(findLessonProblems('# Урок\n\nТекст.\n', 'draft'), []);
});

test('rejects service sections, relative links and invalid quizzes in any status', () => {
  assert.match(findLessonProblems('## Практика 1 — сигнал\n', 'draft')[0], /service section/);
  assert.match(findLessonProblems('[Далее](../next/lesson.md)\n', 'draft')[0], /relative link/);
  assert.match(findLessonProblems(quiz.replace('[ ]', '[x]'), 'draft')[0], /quiz/);
});

test('pairs runnable examples with their output and reads modes', () => {
  const broken = '```csharp run broken\nConsole.WriteLine(READY);\n```\n';
  assert.deepEqual(readExamples(`${example}\n${broken}`), [
    { source: 'Console.WriteLine(1);\n', mode: 'run', expected: '1\n' },
    { source: 'Console.WriteLine(READY);\n', mode: 'broken', expected: undefined },
  ]);
  const crash = '```csharp run crash\nint.Parse("x");\n```\n';
  assert.deepEqual(readExamples(crash), [{ source: 'int.Parse("x");\n', mode: 'crash', expected: undefined }]);
  assert.deepEqual(findLessonProblems(crash, 'draft'), []);
  assert.match(findLessonProblems('```csharp run\nConsole.WriteLine(1);\n```\n', 'draft')[0], /output/);
});
