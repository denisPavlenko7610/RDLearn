// The visit counter of the static site (ADR-019). static-site.mjs publishes this file as _worker.js,
// and _routes.json sends it only the counter address. Without the VISITS D1 binding it answers 503.
const address = "/api/v1/visits";

/** The browser says only which step it made this month; no identifier or date is received. */
const steps = {
  new: "once = once + 1",
  back: "once = once + 1, returned = returned + 1",
  few: "once = MAX(once - 1, 0), few = few + 1",
  many: "few = MAX(few - 1, 0), many = many + 1",
};

const schema =
  "CREATE TABLE IF NOT EXISTS months (month TEXT PRIMARY KEY, once INTEGER NOT NULL DEFAULT 0, " +
  "few INTEGER NOT NULL DEFAULT 0, many INTEGER NOT NULL DEFAULT 0, returned INTEGER NOT NULL DEFAULT 0)";

const reply = (status, body) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
    },
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== address) return env.ASSETS.fetch(request);
    if (!env.VISITS) return reply(503);
    const database = env.VISITS;

    if (request.method === "GET") {
      await database.prepare(schema).run();
      const { results } = await database
        .prepare("SELECT month, once, few, many, returned FROM months ORDER BY month DESC LIMIT 2")
        .all();
      return reply(200, { months: results });
    }

    if (request.method !== "POST") return reply(405);
    // Another site must not add numbers through its visitors' browsers.
    if (request.headers.get("Origin") !== url.origin) return reply(403);
    const step = await request.text();
    if (!Object.hasOwn(steps, step)) return reply(400);

    const month = new Date().toISOString().slice(0, 7);
    await database.batch([
      database.prepare(schema),
      database.prepare("INSERT OR IGNORE INTO months (month) VALUES (?)").bind(month),
      database.prepare(`UPDATE months SET ${steps[step]} WHERE month = ?`).bind(month),
    ]);
    return reply(204);
  },
};
