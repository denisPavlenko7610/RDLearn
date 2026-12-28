import { readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import Ajv from 'ajv';
import { migrations, upgradeManifest } from './migrations.mjs';

const kinds = ['course', 'lesson', 'exercise', 'article', 'track', 'project', 'snippets'];

function kindOf(relativePath) {
  const [area, ...rest] = relativePath.split(path.sep);
  const name = rest.at(-1) ?? '';
  if (area === 'tracks') return 'track';
  if (area === 'articles' && name === 'article.json') return 'article';
  if (area === 'projects' && name === 'project.json') return 'project';
  if (area === 'courses' && name === 'course.json') return 'course';
  if (area === 'courses' && name === 'lesson.json') return 'lesson';
  if (area === 'courses' && name === 'snippets.json') return 'snippets';
  if (area === 'courses' && /-ex-\d+\.json$/.test(name)) return 'exercise';
  return null;
}

async function loadSchemas(contentRoot) {
  const ajv = new Ajv({ allErrors: true, strict: true });
  const schemas = {};
  for (const kind of kinds) {
    const schema = JSON.parse(await readFile(path.join(contentRoot, 'schemas', `${kind}.schema.json`), 'utf8'));
    const target = schema.properties?.schemaVersion?.const;
    if (!Number.isInteger(target)) throw new Error(`${kind}.schema.json must fix schemaVersion with an integer const`);
    schemas[kind] = { target, validate: ajv.compile(schema) };
  }
  return schemas;
}

/** Считает миграцию целиком в памяти. Ничего не пишет. */
export async function planMigration(contentRoot, steps = migrations) {
  const schemas = await loadSchemas(contentRoot);
  const entries = await readdir(contentRoot, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => !path.relative(contentRoot, file).startsWith(`schemas${path.sep}`))
    .sort();
  const changes = [];
  const errors = [];

  for (const file of files) {
    const relativePath = path.relative(contentRoot, file);
    if (relativePath === 'planned-courses.json' || relativePath === 'levels.json') continue;
    const kind = kindOf(relativePath);
    if (!kind) {
      errors.push(`${relativePath}: unknown manifest kind`);
      continue;
    }
    try {
      const before = await readFile(file, 'utf8');
      const manifest = JSON.parse(before);
      const { target, validate } = schemas[kind];
      const upgraded = upgradeManifest(kind, manifest, target, steps);
      if (upgraded === manifest) continue;
      if (!validate(upgraded)) {
        const issues = validate.errors.map((issue) => `${issue.instancePath || '/'} ${issue.message}`);
        throw new Error(`result does not match schema v${target}: ${issues.join('; ')}`);
      }
      changes.push({
        file, relativePath, kind, before, from: manifest.schemaVersion, to: target,
        after: `${JSON.stringify(upgraded, null, 2)}\n`,
      });
    } catch (error) {
      errors.push(`${relativePath}: ${error.message}`);
    }
  }
  return { checked: files.length, changes, errors };
}

/** Записывает план целиком: при сбое уже заменённые файлы возвращаются к исходному тексту. */
export async function applyMigration({ changes, errors }) {
  if (errors.length > 0) throw new Error('refusing to write a migration plan with errors');
  const temporary = (change) => `${change.file}.migrating`;
  const replaced = [];
  try {
    for (const change of changes) await writeFile(temporary(change), change.after, 'utf8');
    for (const change of changes) {
      if (await readFile(change.file, 'utf8') !== change.before) {
        throw new Error(`${change.relativePath} changed after the plan was built`);
      }
      await rename(temporary(change), change.file);
      replaced.push(change);
    }
  } catch (error) {
    for (const change of replaced) await writeFile(change.file, change.before, 'utf8');
    throw error;
  } finally {
    for (const change of changes) await rm(temporary(change), { force: true });
  }
}

export async function runMigration({ args, contentRoot, steps = migrations, log = console.log, logError = console.error }) {
  const unknown = args.filter((argument) => argument !== '--write');
  if (unknown.length > 0) {
    logError(`Unknown argument: ${unknown.join(' ')}. Usage: npm run content:migrate [-- --write]`);
    return 1;
  }
  const plan = await planMigration(contentRoot, steps);
  for (const change of plan.changes) log(`${change.relativePath}: ${change.kind} v${change.from} -> v${change.to}`);
  if (plan.errors.length > 0) {
    logError(`Content migration failed with ${plan.errors.length} error(s), nothing was written:`);
    for (const error of plan.errors) logError(`- ${error}`);
    return 1;
  }
  const summary = `${plan.checked} manifests checked, ${plan.changes.length} to migrate`;
  if (plan.changes.length === 0) {
    log(`${summary}. Content is up to date.`);
  } else if (args.includes('--write')) {
    await applyMigration(plan);
    log(`${summary}. Files updated; run npm run content:validate.`);
  } else {
    log(`${summary}. Dry run: nothing was written. To apply: npm run content:migrate -- --write`);
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await runMigration({ args: process.argv.slice(2), contentRoot: path.join(process.cwd(), 'content') });
}
