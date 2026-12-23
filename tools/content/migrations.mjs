import { isDeepStrictEqual } from 'node:util';

/**
 * Шаги миграции манифестов: Docs/ADR-008-content-migration.md.
 * Шаг поднимает версию одного вида манифеста на единицу и не меняет входной объект:
 *   { kind: 'exercise', from: 1, migrate: (manifest) => ({ ...manifest, language: 'csharp' }) }
 * `schemaVersion` проставляет движок. Опубликованный шаг не редактируют: добавляют следующий.
 */
export const migrations = [];

/** Поля, к которым привязаны прогресс учеников и адреса страниц. */
const stableFields = ['id', 'slug', 'locale'];

/** Возвращает манифест версии `target`; годится и как адаптер при чтении старых файлов. */
export function upgradeManifest(kind, manifest, target, steps = migrations) {
  const version = manifest?.schemaVersion;
  if (!Number.isInteger(version) || version < 1) throw new Error('schemaVersion must be a positive integer');
  if (version > target) throw new Error(`schemaVersion ${version} is newer than the supported ${target}`);

  let current = manifest;
  for (let from = version; from < target; from += 1) {
    const matching = steps.filter((step) => step.kind === kind && step.from === from);
    if (matching.length !== 1) {
      throw new Error(`expected one ${kind} migration ${from} -> ${from + 1}, found ${matching.length}`);
    }
    // Копия защищает исходный объект от шага, который меняет его на месте.
    current = { ...matching[0].migrate(structuredClone(current)), schemaVersion: from + 1 };
    for (const field of stableFields) {
      if (!isDeepStrictEqual(current[field], manifest[field])) {
        throw new Error(`migration ${from} -> ${from + 1} changes stable field "${field}"`);
      }
    }
  }
  return current;
}
