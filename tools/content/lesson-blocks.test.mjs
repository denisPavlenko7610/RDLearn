import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findLessonProblems, readExamples } from './lesson-blocks.mjs';

const quiz = '```quiz cs-q-001\nЧто выведет `1 + 1`?\n- [ ] 11\n- [x] 2\n> Это числа.\n```\n';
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
    { language: 'csharp', source: 'Console.WriteLine(1);\n', mode: 'run', expected: '1\n' },
    { language: 'csharp', source: 'Console.WriteLine(READY);\n', mode: 'broken', expected: undefined },
  ]);
  const crash = '```csharp run crash\nint.Parse("x");\n```\n';
  assert.deepEqual(readExamples(crash), [{ language: 'csharp', source: 'int.Parse("x");\n', mode: 'crash', expected: undefined }]);
  assert.deepEqual(findLessonProblems(crash, 'draft'), []);
  assert.match(findLessonProblems('```csharp run\nConsole.WriteLine(1);\n```\n', 'draft')[0], /output/);
});

test('reads the requests of a server example', () => {
  const server = '```aspnet run\napp.Run();\n---\nGET /depot\n```\n\n```text output\nGET /depot\n200 OK\n```\n';
  const [found] = readExamples(server);
  assert.equal(found.mode, 'run');
  assert.equal(found.expected, 'GET /depot\n200 OK\n');
  assert.match(JSON.stringify(found), /GET \/depot/);
  assert.deepEqual(findLessonProblems(server, 'draft'), []);
});

test('rejects invalid predict and order steps in any status', () => {
  const predict = '```predict cs-q-002\nЧто выведет?\n---\nConsole.WriteLine(1);\n= 1\n> Это число.\n```\n';
  const order = '```order\nСобери.\n1. a();\n2. b();\n> Сначала a.\n```\n';
  assert.deepEqual(findLessonProblems(`${predict}\n${order}`, 'draft'), []);
  assert.match(findLessonProblems(predict.replace('= 1\n', ''), 'draft')[0], /predict/);
  assert.match(findLessonProblems(order.replace('2.', '3.'), 'draft')[0], /order/);
});

test('rejects invalid fill and bug steps in any status', () => {
  const fill = '```fill cs-q-003\nЧто вставить?\n---\nint a = [[1|"1"]];\n> Это число.\n```\n';
  const bug = '```bug\nГде ошибка?\n---\nint a = 1;\na = "2"; <-\n> Это строка.\n```\n';
  assert.deepEqual(findLessonProblems(`${fill}\n${bug}`, 'draft'), []);
  assert.match(findLessonProblems(fill.replace('[[1|"1"]]', '1'), 'draft')[0], /fill/);
  assert.match(findLessonProblems(bug.replace(' <-', ''), 'draft')[0], /bug/);
});

test('rejects invalid pairs and talk steps in any status', () => {
  const pairs = '```pairs\nСоедини.\na = 1\nb = 2\nc = 3\n> Так.\n```\n';
  const talk = '```talk\nspeaker: ren\nЧто дальше?\n- чай => Идём.\n- код => Пишем.\n```\n';
  assert.deepEqual(findLessonProblems(`${pairs}\n${talk}`, 'draft'), []);
  assert.match(findLessonProblems(pairs.replace('c = 3\n', ''), 'draft')[0], /pairs/);
  assert.match(findLessonProblems(pairs.replace('Соедини.\n', 'Соедини.\n---\n'), 'draft')[0], /pairs/);
  assert.match(findLessonProblems(talk.replace('ren', 'bob'), 'draft')[0], /talk/);
});

test('rejects unknown algorithms, unsuitable data and broken diagrams in any status', () => {
  const steps = '```steps binary-search\ndata: 1, 3, 5\ntarget: 3\n```\n';
  const diagram = '```diagram\nOrder <class>\nCart <class>\n---\nOrder -> Cart\n> Заказ знает корзину.\n```\n';
  assert.deepEqual(findLessonProblems(`${steps}\n${diagram}`, 'draft'), []);
  assert.match(findLessonProblems(steps.replace('binary-search', 'magic'), 'draft')[0], /magic/);
  const plane = '```plane distance\nA: 0, 0\n> Двигай точку.\n```\n';
  assert.deepEqual(findLessonProblems(plane, 'draft'), []);
  assert.match(findLessonProblems(plane.replace('A:', 'Z:'), 'draft')[0], /plane block/);
  assert.match(findLessonProblems(steps.replace('1, 3, 5', '1, x'), 'draft')[0], /steps/);
  assert.match(findLessonProblems(diagram.replace('-> Cart', '-> Bag'), 'draft')[0], /diagram/);
  assert.match(findLessonProblems(diagram.replace('> Заказ знает корзину.\n', ''), 'draft')[0], /diagram/);
});

test('a comparison covers every language a learner may know', () => {
  const others = 'python javascript typescript java cpp c php go kotlin swift rust';
  const compare = `\`\`\`compare csharp\nint a = 1;\n=== ${others}\na = 1\n> Иначе.\n\`\`\`\n`;
  assert.deepEqual(findLessonProblems(compare, 'draft'), []);
  assert.match(findLessonProblems(compare.replace(' rust', ''), 'draft')[0], /without rust/);
  assert.match(findLessonProblems(compare.replace('> Иначе.\n', ''), 'draft')[0], /compare/);
});

test('questions that come back for review need a permanent ID', () => {
  for (const broken of [' ', ' cs-ex-001', ' cs-q-1', ' cs-q-001 extra']) {
    assert.match(findLessonProblems(quiz.replace(' cs-q-001', broken), 'draft')[0], /permanent ID/);
  }
});
