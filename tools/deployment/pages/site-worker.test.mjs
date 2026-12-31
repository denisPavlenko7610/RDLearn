import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import worker, { quotaDayStart } from "./site-worker.js";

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

const quotaRequest = () => new Request(`${origin}/api/v1/cloud-usage`);
const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
const key = JSON.stringify({ project_id: "rdlearn-f57a1", client_email: "stats@demo", private_key: privateKey });

/** The cache of Cloudflare and Google itself, both in memory. */
function fakeWorld(t, answer) {
  const stored = new Map();
  const asked = [];
  t.mock.method(globalThis, "fetch", async (address, options = {}) => {
    asked.push(String(address));
    if (String(address).startsWith("https://oauth2.")) return Response.json({ access_token: "token" });
    assert.equal(options.headers.Authorization, "Bearer token");
    return answer(new URL(address).searchParams);
  });
  globalThis.caches = {
    default: {
      match: async ({ url }) => stored.get(url)?.clone(),
      put: async ({ url }, response) => void stored.set(url, response),
    },
  };
  t.after(() => delete globalThis.caches);
  return asked;
}

test("the free quota of today comes from the statistics of Google and is asked once for everybody", async (t) => {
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
  const first = await worker.fetch(quotaRequest(), { FIREBASE_USAGE_KEY: key }, context);

  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), { reads: 120, writes: 30, deletes: 0, bytes: 2048 });
  assert.equal(asked.length, 5);
  const second = await worker.fetch(quotaRequest(), { FIREBASE_USAGE_KEY: key }, context);
  assert.equal((await second.json()).reads, 120);
  assert.equal(asked.length, 5);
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
  const env = { VISITS: { ...database, prepare: sql => ({ ...database.prepare(sql), run: exhausted }), batch: exhausted } };
  const get = await worker.fetch(new Request(origin + "/api/v1/visits"), env);
  const post = await send(env, "new");
  for (const response of [get, post]) {
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(await response.text(), "");
  }
  assert.equal(calls, 2);
});
