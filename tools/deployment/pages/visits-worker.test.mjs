import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import worker from "./visits-worker.js";

/** The part of D1 the counter uses, on SQLite in memory. */
function d1() {
  const sqlite = new DatabaseSync(":memory:");
  const statement = (sql, values = []) => ({
    bind: (...bound) => statement(sql, bound),
    run: async () => void sqlite.prepare(sql).run(...values),
    all: async () => ({ results: sqlite.prepare(sql).all(...values).map((row) => ({ ...row })) }),
  });
  return {
    prepare: (sql) => statement(sql),
    batch: async (list) => {
      for (const item of list) await item.run();
    },
  };
}

const origin = "https://rdlearn.pages.dev";
const send = (env, body, from = origin) =>
  worker.fetch(
    new Request(`${origin}/api/v1/visits`, { method: "POST", body, headers: { Origin: from } }),
    env,
  );
const read = async (env) =>
  (await worker.fetch(new Request(`${origin}/api/v1/visits`), env)).json();

test("a visitor moves between the frequency groups and is counted once", async () => {
  const env = { VISITS: d1() };
  for (const step of ["new", "back", "new", "few", "few", "many"]) {
    assert.equal((await send(env, step)).status, 204);
  }

  const [month] = (await read(env)).months;
  assert.deepEqual(
    { once: month.once, few: month.few, many: month.many, returned: month.returned },
    { once: 1, few: 1, many: 1, returned: 1 },
  );
});

test("foreign sites and unknown steps change nothing", async () => {
  const env = { VISITS: d1() };

  assert.equal((await send(env, "new", "https://example.com")).status, 403);
  assert.equal((await send(env, "once = 100")).status, 400);
  assert.deepEqual((await read(env)).months, []);
});

test("without the database the counter only says it is unavailable", async () => {
  assert.equal((await send({}, "new")).status, 503);
});
