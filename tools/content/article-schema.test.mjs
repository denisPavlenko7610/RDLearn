import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import Ajv from 'ajv';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url));
const schema = JSON.parse(await readFile(path.join(repositoryRoot, 'content', 'schemas', 'article.schema.json'), 'utf8'));
const validateArticle = new Ajv({allErrors: true, strict: true}).compile(schema);

const validArticle = {
  schemaVersion: 1,
  id: 'kb-csharp-variables',
  slug: 'csharp-variables',
  locale: 'ru',
  revision: 1,
  status: 'draft',
  title: 'Переменные в C#',
  body: 'article.md',
  tags: ['csharp', 'variables'],
  aliases: ['переменная'],
  relatedIds: ['kb-csharp-types'],
  verifiedVersion: '.NET 10',
  sourceLinks: [{label: 'Microsoft Learn', url: 'https://learn.microsoft.com/dotnet/csharp/language-reference/'}],
};

test('accepts a complete Article v1 manifest with a Markdown body', () => {
  assert.equal(validateArticle(validArticle), true);
});

test('requires version and source metadata', () => {
  const article = structuredClone(validArticle);
  delete article.verifiedVersion;
  article.sourceLinks = [];

  assert.equal(validateArticle(article), false);
  assert.ok(validateArticle.errors?.some((error) => error.keyword === 'required'));
  assert.ok(validateArticle.errors?.some((error) => error.keyword === 'minItems'));
});

test('rejects unsafe body paths and non-HTTP source links', () => {
  const article = structuredClone(validArticle);
  article.body = '../private.md';
  article.sourceLinks[0].url = 'javascript:alert(1)';

  assert.equal(validateArticle(article), false);
  assert.ok(validateArticle.errors?.some((error) => error.instancePath === '/body'));
  assert.ok(validateArticle.errors?.some((error) => error.instancePath === '/sourceLinks/0/url'));
});

test('rejects duplicate aliases and unknown manifest fields', () => {
  const article = {...validArticle, aliases: ['C# variables', 'C# variables'], publishedAt: '2026-12-20'};

  assert.equal(validateArticle(article), false);
  assert.ok(validateArticle.errors?.some((error) => error.keyword === 'uniqueItems'));
  assert.ok(validateArticle.errors?.some((error) => error.keyword === 'additionalProperties'));
});