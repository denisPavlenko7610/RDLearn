import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { applyMigration, planMigration, runMigration } from './migrate.mjs';
import { upgradeManifest } from './migrations.mjs';

const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url));
const addSummary = { kind: 'track', from: 1, migrate: (track) => ({ ...track, summary: 'Маршрут' }) };

/** Копия настоящего контента, где схема трека уже перешла на v2 с новым обязательным полем. */
async function withTrackV2(run) {
  const root = await mkdtemp(path.join(tmpdir(), 'rdlearn-migrate-'));
  const contentRoot = path.join(root, 'content');
  try {
    await cp(path.join(repositoryRoot, 'content'), contentRoot, { recursive: true });
    const schemaPath = path.join(contentRoot, 'schemas', 'track.schema.json');
    const schema = JSON.parse(await readFile(schemaPath, 'utf8'));
    schema.properties.schemaVersion.const = 2;
    schema.properties.summary = { type: 'string' };
    schema.required.push('summary');
    await writeFile(schemaPath, JSON.stringify(schema), 'utf8');
    await run(contentRoot, root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function snapshot(directory) {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  const files = {};
  for (const entry of entries.filter((item) => item.isFile())) {
    const file = path.join(entry.parentPath, entry.name);
    files[path.relative(directory, file)] = [await readFile(file, 'base64'), (await stat(file)).mtimeMs];
  }
  return files;
}

async function migrate(contentRoot, args, steps) {
  const output = [];
  const log = (line) => output.push(line);
  const code = await runMigration({ args, contentRoot, steps, log, logError: log });
  return { code, output: output.join('\n') };
}

test('current content needs no migration', () => {
  const result = spawnSync(process.execPath, [path.join(repositoryRoot, 'tools', 'content', 'migrate.mjs')],
    { cwd: repositoryRoot, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /0 to migrate\. Content is up to date/);
});

test('dry run reports the change and leaves every source file untouched', async () => {
  await withTrackV2(async (contentRoot) => {
    const before = await snapshot(contentRoot);
    const { code, output } = await migrate(contentRoot, [], [addSummary]);
    assert.equal(code, 0, output);
    assert.match(output, /programming-start\.json: track v1 -> v2/);
    assert.match(output, /Dry run: nothing was written/);
    assert.deepEqual(await snapshot(contentRoot), before);
  });
});

test('--write changes only migrated manifests and a second run does nothing', async () => {
  await withTrackV2(async (contentRoot) => {
    const before = await snapshot(contentRoot);
    assert.equal((await migrate(contentRoot, ['--write'], [addSummary])).code, 0);
    const after = await snapshot(contentRoot);
    const trackFiles = Object.keys(before).filter((file) => path.dirname(file) === 'tracks' && file.endsWith('.json'));
    for (const file of trackFiles) {
      const track = JSON.parse(await readFile(path.join(contentRoot, file), 'utf8'));
      assert.equal(track.schemaVersion, 2);
      assert.equal(track.summary, 'Маршрут');
    }
    const withoutTracks = (files) => Object.fromEntries(Object.entries(files).filter(([file]) => !trackFiles.includes(file)));
    assert.deepEqual(withoutTracks(after), withoutTracks(before));

    assert.match((await migrate(contentRoot, ['--write'], [addSummary])).output, /0 to migrate/);
    assert.deepEqual(await snapshot(contentRoot), after);
  });
});

test('any error blocks the whole write', async () => {
  const cases = [
    [[], /expected one track migration 1 -> 2, found 0/],
    [[{ ...addSummary, migrate: (track) => track }], /does not match schema v2: .*summary/],
    [[{ ...addSummary, migrate: (track) => ({ ...track, summary: '', id: 'renamed' }) }], /changes stable field "id"/],
  ];
  await withTrackV2(async (contentRoot) => {
    const before = await snapshot(contentRoot);
    for (const [steps, message] of cases) {
      const { code, output } = await migrate(contentRoot, ['--write'], steps);
      assert.equal(code, 1);
      assert.match(output, message);
    }
    await writeFile(path.join(contentRoot, 'courses', 'notes.json'), '{}', 'utf8');
    const { code, output } = await migrate(contentRoot, ['--write'], [addSummary]);
    assert.equal(code, 1);
    assert.match(output, /notes\.json: unknown manifest kind/);
    await rm(path.join(contentRoot, 'courses', 'notes.json'));
    assert.deepEqual(await snapshot(contentRoot), before);
  });
});

test('a mistyped flag is rejected', async () => {
  await withTrackV2(async (contentRoot) => {
    const { code, output } = await migrate(contentRoot, ['--wirte'], [addSummary]);
    assert.equal(code, 1);
    assert.match(output, /Unknown argument: --wirte/);
  });
});

test('a failed write restores the files that were already replaced', async () => {
  await withTrackV2(async (contentRoot) => {
    const plan = await planMigration(contentRoot, [addSummary]);
    const trackChanges = [...plan.changes];
    const courseFile = path.join(contentRoot, 'courses', 'csharp', 'basic', 'course.json');
    // Второй файл изменили после расчёта плана: запись останавливается на нём.
    plan.changes.push({ file: courseFile, relativePath: 'course.json', before: 'stale', after: '{}' });
    const course = await readFile(courseFile, 'utf8');

    await assert.rejects(applyMigration(plan), /course\.json changed after the plan was built/);
    for (const {file, before} of trackChanges) assert.equal(await readFile(file, 'utf8'), before);
    assert.equal(await readFile(courseFile, 'utf8'), course);
    const leftovers = (await readdir(contentRoot, { recursive: true })).filter((name) => name.endsWith('.migrating'));
    assert.deepEqual(leftovers, []);
  });
});

test('upgradeManifest chains steps without mutating its input', () => {
  const steps = [
    { kind: 'lesson', from: 2, migrate: (lesson) => ({ ...lesson, tags: [...lesson.tags, 'v3'] }) },
    { kind: 'lesson', from: 1, migrate: (lesson) => { lesson.tags.push('v2'); return lesson; } },
  ];
  const lesson = { schemaVersion: 1, id: 'cs-lesson-001', tags: [] };
  assert.deepEqual(upgradeManifest('lesson', lesson, 3, steps),
    { schemaVersion: 3, id: 'cs-lesson-001', tags: ['v2', 'v3'] });
  assert.deepEqual(lesson, { schemaVersion: 1, id: 'cs-lesson-001', tags: [] });
  assert.throws(() => upgradeManifest('lesson', { schemaVersion: 4 }, 3, steps), /newer than the supported 3/);
  assert.throws(() => upgradeManifest('lesson', { id: 'x' }, 3, steps), /positive integer/);
});
