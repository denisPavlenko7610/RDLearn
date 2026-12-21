import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import Ajv from 'ajv';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url));
const schema = JSON.parse(await readFile(path.join(repositoryRoot, 'content', 'schemas', 'project.schema.json'), 'utf8'));
const validateProject = new Ajv({allErrors: true, strict: true}).compile(schema);

const validProject = {
  schemaVersion: 1,
  id: 'log-analyzer',
  slug: 'log-analyzer',
  locale: 'ru',
  revision: 1,
  status: 'draft',
  title: 'Анализатор логов',
  goal: 'Разобрать строки журнала и подготовить сводный отчёт.',
  prerequisites: ['csharp-basics'],
  starterFiles: [{path: 'Program.cs', content: 'Console.WriteLine("Start");'}],
  requirements: ['Подсчитать количество записей каждого уровня.'],
  optionalTasks: ['Добавить группировку по источнику.'],
  rubric: [
    {id: 'correctness', description: 'Корректность результата', weight: 80, evaluation: 'automated'},
    {id: 'readability', description: 'Читаемость кода', weight: 20, evaluation: 'self-check'},
  ],
  solution: 'Решение доступно после попытки.',
  platforms: {
    dotnet: {
      environment: '.NET 10',
      browserLimitations: ['Файловая система доступна только через предоставленные входные данные.'],
    },
  },
  links: [{kind: 'repository', label: 'Исходный код', url: 'https://example.com/log-analyzer'}],
};

test('accepts a project manifest with platform environment, browser limits, and links', () => {
  assert.equal(validateProject(validProject), true);
});

test('requires at least one platform and one link', () => {
  const project = structuredClone(validProject);
  project.platforms = {};
  project.links = [];

  assert.equal(validateProject(project), false);
  assert.ok(validateProject.errors?.some((error) => error.keyword === 'minProperties'));
  assert.ok(validateProject.errors?.some((error) => error.keyword === 'minItems'));
});

test('requires a valid starter file path, requirements, and rubric criteria', () => {
  const project = structuredClone(validProject);
  project.starterFiles[0].path = '../outside.cs';
  project.requirements = [];
  project.rubric[0].weight = 101;

  assert.equal(validateProject(project), false);
  assert.ok(validateProject.errors?.some((error) => error.instancePath === '/starterFiles/0/path'));
  assert.ok(validateProject.errors?.some((error) => error.instancePath === '/requirements'));
  assert.ok(validateProject.errors?.some((error) => error.instancePath === '/rubric/0/weight'));
});

test('rejects invalid platform identifiers, missing environment details, and unsafe URLs', () => {
  const project = structuredClone(validProject);
  project.platforms['Unity 6'] = {browserLimitations: []};
  project.links[0].url = 'javascript:alert(1)';

  assert.equal(validateProject(project), false);
  assert.ok(validateProject.errors?.some((error) => error.keyword === 'propertyNames'));
  assert.ok(validateProject.errors?.some((error) => error.instancePath === '/platforms/Unity 6'));
  assert.ok(validateProject.errors?.some((error) => error.instancePath === '/links/0/url'));
});

test('rejects unknown project and platform fields', () => {
  const project = structuredClone(validProject);
  project.previewImage = 'cover.png';
  project.platforms.dotnet.runtimeVersion = '10.0';

  assert.equal(validateProject(project), false);
  assert.ok(validateProject.errors?.some((error) => error.keyword === 'additionalProperties'));
});