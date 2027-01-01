import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, test } from "node:test";
import worker, { quotaDayStart } from "./site-worker.js";

const migration = readFileSync(new URL("./migrations/0001_create_months.sql", import.meta.url), "utf8");

/** The part of D1 the counter uses, on SQLite in memory. */
function d1(sqlite = new DatabaseSync(":memory:")) {
  sqlite.exec(migration);
  const prepared = [];
  const changedRows = [];
  const statement = (sql, values = []) => ({
    bind: (...bound) => statement(sql, bound),
    run: async () => {
      const result = sqlite.prepare(sql).run(...values);
      changedRows.push(result.changes);
      return { meta: { changes: result.changes } };
    },
    all: async () => ({ results: sqlite.prepare(sql).all(...values).map((row) => ({ ...row })) }),
  });
  return {
    prepare: (sql) => {
      prepared.push(sql);
      return statement(sql);
    },
    prepared,
    changedRows,
  };
}

function memoryCache() {
  const entries = new Map();
  return {
    match: async request => {
      const entry = entries.get(request.url);
      if (!entry || entry.expiresAt <= Date.now()) {
        entries.delete(request.url);
        return null;
      }
      return entry.response.clone();
    },
    put: async (request, response) => {
      const maxAge = Number(/max-age=(\d+)/i.exec(response.headers.get("Cache-Control") ?? "")?.[1] ?? 0);
      entries.set(request.url, { response: response.clone(), expiresAt: Date.now() + maxAge * 1000 });
    },
    delete: async request => entries.delete(request.url),
  };
}

beforeEach(() => {
  globalThis.caches = { default: memoryCache() };
});

const origin = "https://rdlearn.pages.dev";
const send = (env, body, from = origin) =>
  worker.fetch(
    new Request(`${origin}/api/v1/visits`, { method: "POST", body, headers: { Origin: from } }),
    env,
  );
const read = async (env) =>
  (await worker.fetch(new Request(`${origin}/api/v1/visits`), env)).json();

test("the D1 migration supports new and populated databases without request-time DDL", async () => {
  const fresh = d1();
  const freshEnv = { VISITS: fresh };
  assert.deepEqual((await read(freshEnv)).months, []);
  assert.equal((await send(freshEnv, "new")).status, 204);
  assert.ok(fresh.prepared.every((sql) => !/^\s*CREATE\s+TABLE/i.test(sql)));

  const existingSqlite = new DatabaseSync(":memory:");
  existingSqlite.exec(migration);
  existingSqlite
    .prepare("INSERT INTO months (month, once, few, many, returned) VALUES (?, ?, ?, ?, ?)")
    .run("9999-12", 7, 2, 1, 3);
  const existing = d1(existingSqlite);
  const existingEnv = { VISITS: existing };
  assert.deepEqual((await read(existingEnv)).months, [
    { month: "9999-12", once: 7, few: 2, many: 1, returned: 3 },
  ]);
  assert.equal((await send(existingEnv, "back")).status, 204);
  assert.deepEqual((await read(existingEnv)).months.find(({ month }) => month === "9999-12"), {
    month: "9999-12",
    once: 7,
    few: 2,
    many: 1,
    returned: 3,
  });
  assert.ok(existing.prepared.every((sql) => !/^\s*CREATE\s+TABLE/i.test(sql)));
});

test("visitor statistics coalesce, expire, invalidate and fall back with their observation date", async t => {
  t.mock.method(console, "error", () => {});
  let now = Date.parse("2027-01-01T10:00:00Z");
  t.mock.method(Date, "now", () => now);
  const database = d1();
  const prepare = database.prepare.bind(database);
  let unavailable = false;
  database.prepare = sql => {
    if (unavailable && sql.startsWith("SELECT")) return { all: async () => { throw new Error("D1 unavailable"); } };
    return prepare(sql);
  };
  const env = { VISITS: database };
  const context = { waitUntil: promise => promise };
  const fetchVisits = () => worker.fetch(new Request(`${origin}/api/v1/visits`), env, context);

  const [first, simultaneous] = await Promise.all([fetchVisits(), fetchVisits()]);
  const initial = await first.json();
  assert.equal((await simultaneous.json()).asOf, now);
  assert.equal(initial.asOf, now);
  assert.equal(database.prepared.filter(sql => sql.startsWith("SELECT")).length, 1);
  await fetchVisits();
  assert.equal(database.prepared.filter(sql => sql.startsWith("SELECT")).length, 1);

  now += 15 * 60 * 1000 + 1;
  const refreshed = await fetchVisits();
  const refreshedData = await refreshed.json();
  assert.equal(refreshedData.asOf, now);
  assert.equal(database.prepared.filter(sql => sql.startsWith("SELECT")).length, 2);

  assert.equal((await send(env, "new")).status, 204);
  const afterWrite = await fetchVisits();
  assert.equal((await afterWrite.json()).months.length, 1);
  assert.equal(database.prepared.filter(sql => sql.startsWith("SELECT")).length, 3);

  now += 15 * 60 * 1000 + 1;
  unavailable = true;
  const stale = await fetchVisits();
  assert.equal(stale.status, 200);
  assert.equal(stale.headers.get("X-Statistics-Stale"), "true");
  assert.equal((await stale.json()).asOf, now - 15 * 60 * 1000 - 1);
});

test("each first visit step uses one UPSERT and changes exactly one row", async () => {
  const cases = [
    ["new", { once: 1, few: 0, many: 0, returned: 0 }],
    ["back", { once: 1, few: 0, many: 0, returned: 1 }],
    ["few", { once: 0, few: 1, many: 0, returned: 0 }],
    ["many", { once: 0, few: 0, many: 1, returned: 0 }],
  ];

  for (const [step, expected] of cases) {
    const database = d1();
    const env = { VISITS: database };
    assert.equal((await send(env, step)).status, 204, step);
    assert.deepEqual(database.changedRows, [1], step);
    assert.equal(database.prepared.length, 1, step);
    assert.match(database.prepared[0], /ON CONFLICT\s*\(month\)\s*DO UPDATE/i);
    const [month] = (await read(env)).months;
    assert.deepEqual(
      { once: month.once, few: month.few, many: month.many, returned: month.returned },
      expected,
      step,
    );
  }
});

test("a visitor moves between the frequency groups and is counted once", async () => {
  const env = { VISITS: d1() };
  const steps = ["new", "back", "new", "few", "few", "many"];
  for (const step of steps) {
    assert.equal((await send(env, step)).status, 204);
  }
  assert.deepEqual(env.VISITS.changedRows, Array(steps.length).fill(1));
  assert.equal(env.VISITS.prepared.length, steps.length);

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

const quotaRequest = () => new Request(`${origin}/api/v1/cloud-usage`);
const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
const key = JSON.stringify({ project_id: "rdlearn-f57a1", client_email: "stats@demo", private_key: privateKey });

/** The cache of Cloudflare and Google itself, both in memory. */
function fakeWorld(t, answer) {
  const asked = [];
  t.mock.method(globalThis, "fetch", async (address, options = {}) => {
    asked.push(String(address));
    if (String(address).startsWith("https://oauth2.")) return Response.json({ access_token: "token" });
    assert.equal(options.headers.Authorization, "Bearer token");
    return answer(new URL(address).searchParams);
  });
  globalThis.caches = { default: memoryCache() };
  t.after(() => delete globalThis.caches);
  return asked;
}

test("the free quota of today comes from the statistics of Google and is asked once for everybody", async (t) => {
  const now = Date.parse("2027-01-01T10:00:00Z");
  t.mock.method(Date, "now", () => now);
  const answers = { read_count: 120, write_count: 30, delete_count: 0 };
  const asked = fakeWorld(t, (query) => {
    const name = /([a-z_]+)"$/.exec(query.get("filter"))[1];
    if (name === "data_and_index_storage_bytes") {
      const point = (int64Value) => ({ value: { int64Value } });
      return Response.json({ timeSeries: [{ points: [point("2048"), point("1024")] }] });
    }
    assert.equal(query.get("aggregation.perSeriesAligner"), "ALIGN_SUM");
    // A day without deletions has no series at all.
    const count = answers[name];
    return Response.json(count ? { timeSeries: [{ points: [{ value: { int64Value: String(count) } }] }] } : {});
  });
  const context = { waitUntil: (promise) => promise };
  const [first, simultaneous] = await Promise.all([
    worker.fetch(quotaRequest(), { FIREBASE_USAGE_KEY: key }, context),
    worker.fetch(quotaRequest(), { FIREBASE_USAGE_KEY: key }, context),
  ]);

  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), { reads: 120, writes: 30, deletes: 0, bytes: 2048, asOf: now });
  assert.equal((await simultaneous.json()).asOf, now);
  assert.equal(asked.length, 5);
  const second = await worker.fetch(quotaRequest(), { FIREBASE_USAGE_KEY: key }, context);
  assert.equal((await second.json()).reads, 120);
  assert.equal(asked.length, 5);
});

test("Firebase usage cache expires and serves dated stale statistics when Google is unavailable", async t => {
  t.mock.method(console, "error", () => {});
  let now = Date.parse("2027-01-01T10:00:00Z");
  t.mock.method(Date, "now", () => now);
  let unavailable = false;
  const asked = fakeWorld(t, query => {
    if (unavailable) return new Response("Google unavailable", { status: 503 });
    const name = /([a-z_]+)"$/.exec(query.get("filter"))[1];
    if (name === "data_and_index_storage_bytes") {
      return Response.json({ timeSeries: [{ points: [{ value: { int64Value: "2048" } }] }] });
    }
    const counts = { read_count: 120, write_count: 30, delete_count: 0 };
    const count = counts[name];
    return Response.json(count ? { timeSeries: [{ points: [{ value: { int64Value: String(count) } }] }] } : {});
  });
  const context = { waitUntil: promise => promise };
  const load = () => worker.fetch(quotaRequest(), { FIREBASE_USAGE_KEY: key }, context);

  const first = await load();
  const firstData = await first.json();
  assert.equal(firstData.asOf, now);
  assert.equal(asked.length, 5);

  now += 15 * 60 * 1000 + 1;
  const refreshed = await load();
  const refreshedData = await refreshed.json();
  assert.equal(refreshedData.asOf, now);
  assert.equal(asked.length, 10);

  now += 15 * 60 * 1000 + 1;
  unavailable = true;
  const stale = await load();
  assert.equal(stale.status, 200);
  assert.equal(stale.headers.get("X-Statistics-Stale"), "true");
  assert.equal((await stale.json()).asOf, refreshedData.asOf);
  assert.equal(asked.length, 15);
});

test("a refusal of Google, a broken key and a missing one are only an unavailable number", async (t) => {
  t.mock.method(console, "error", () => {});
  fakeWorld(t, () => new Response("secret details", { status: 403 }));
  const context = { waitUntil: () => {} };

  assert.equal((await worker.fetch(quotaRequest(), {}, context)).status, 503);
  const broken = JSON.stringify({ ...JSON.parse(key), project_id: undefined });
  const foreign = JSON.stringify({ ...JSON.parse(key), project_id: "demo" });
  const withLineBreaks = key.replaceAll("\\n", "\n");
  for (const [value, cause] of [
    [key, "monitoring 403"],
    [withLineBreaks, "monitoring 403"],
    ["{", "key is not JSON"],
    [broken, "key has no project_id"],
    [foreign, "key of another project"],
  ]) {
    const response = await worker.fetch(quotaRequest(), { FIREBASE_USAGE_KEY: value }, context);
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { cause });
  }
});

test("the day of the quota starts at midnight in California, in winter and in summer", () => {
  const start = (now) => new Date(quotaDayStart(Date.parse(now))).toISOString();
  assert.equal(start("2026-12-30T15:14:18.500Z"), "2026-12-30T08:00:00.000Z");
  assert.equal(start("2026-12-30T07:59:59Z"), "2026-12-29T08:00:00.000Z");
  assert.equal(start("2027-07-01T12:00:00Z"), "2027-07-01T07:00:00.000Z");
});

test("D1 exhaustion returns an uncached 503 for reads and writes without retrying", async (t) => {
  t.mock.method(console, "error", () => {});
  const database = d1();
  let calls = 0;
  const exhausted = async () => {
    calls++;
    throw new Error("D1 daily quota exhausted");
  };
  const env = {
    VISITS: {
      ...database,
      prepare: () => ({ all: exhausted, bind: () => ({ run: exhausted }) }),
    },
  };
  const get = await worker.fetch(new Request(origin + "/api/v1/visits"), env);
  const post = await send(env, "new");
  for (const response of [get, post]) {
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(await response.text(), "");
  }
  assert.equal(calls, 2);
});
