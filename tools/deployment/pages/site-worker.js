// The code of the static site: the visit counter (ADR-019) and the free quota of Firestore (ADR-037).
// static-site.mjs publishes this file as _worker.js, and _routes.json sends it only these two addresses.
// Without the VISITS binding or the FIREBASE_USAGE_KEY secret the address answers 503.
const visitsAddress = "/api/v1/visits";
const quotaAddress = "/api/v1/cloud-usage";

/** The browser says only which step it made this month; no identifier or date is received. */
const steps = {
  new: { initial: [1, 0, 0, 0], update: "once = once + 1" },
  back: { initial: [1, 0, 0, 1], update: "once = once + 1, returned = returned + 1" },
  few: { initial: [0, 1, 0, 0], update: "once = MAX(once - 1, 0), few = few + 1" },
  many: { initial: [0, 0, 1, 0], update: "few = MAX(few - 1, 0), many = many + 1" },
};

const reply = (status, body) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
    },
  });

const statisticsCacheSeconds = 15 * 60;
const staleStatisticsCacheSeconds = 24 * 60 * 60;
const pendingStatistics = new Map();

function statisticsCacheKeys(request) {
  const fresh = new Request(request.url);
  const staleUrl = new URL(request.url);
  staleUrl.searchParams.set("__stale", "1");
  return { fresh, stale: new Request(staleUrl) };
}

function staleStatistics(response) {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store");
  headers.set("X-Statistics-Stale", "true");
  return new Response(response.body, { status: response.status, headers });
}

async function cacheStatistics(request, context, load) {
  const { fresh, stale } = statisticsCacheKeys(request);
  const match = (key) => caches.default.match(key).catch(() => null);
  const cached = await match(fresh);
  if (cached) return cached;

  const key = fresh.url;
  const pending = pendingStatistics.get(key);
  if (pending) return (await pending).clone();

  const operation = (async () => {
    let response;
    try {
      response = await load();
    } catch (error) {
      const saved = await match(stale);
      if (saved) {
        console.error("Statistics source unavailable; serving stale data", error instanceof Error ? error.name : "unknown");
        return staleStatistics(saved);
      }
      throw error;
    }

    if (!response.ok) {
      const saved = await match(stale);
      if (saved) {
        console.error("Statistics source returned an error; serving stale data", response.status);
        return staleStatistics(saved);
      }
      return response;
    }

    const freshCopy = response.clone();
    freshCopy.headers.set("Cache-Control", `public, max-age=${statisticsCacheSeconds}`);
    const staleCopy = response.clone();
    staleCopy.headers.set("Cache-Control", `public, max-age=${staleStatisticsCacheSeconds}`);
    const stored = Promise.all([caches.default.put(fresh, freshCopy), caches.default.put(stale, staleCopy)]).catch(
      () => undefined,
    );
    context?.waitUntil(stored);
    await stored;
    return response;
  })();

  pendingStatistics.set(key, operation);
  try {
    return await operation;
  } finally {
    if (pendingStatistics.get(key) === operation) pendingStatistics.delete(key);
  }
}

async function invalidateStatistics(request, context) {
  const { fresh, stale } = statisticsCacheKeys(request);
  const deleted = Promise.all([caches.default.delete(fresh), caches.default.delete(stale)]).catch(() => undefined);
  context?.waitUntil(deleted);
  await deleted;
}

async function answerVisits(request, env, origin, context) {

  if (request.method === "GET") {
    return cacheStatistics(request, context, async () => {
      if (!env.VISITS) return reply(503);
      const { results } = await env.VISITS
        .prepare("SELECT month, once, few, many, returned FROM months ORDER BY month DESC LIMIT 2")
        .all();
      return reply(200, { months: results, asOf: Date.now() });
    });
  }

  if (request.method !== "POST") return reply(405);
  if (!env.VISITS) return reply(503);
  // Another site must not add numbers through its visitors' browsers.
  if (request.headers.get("Origin") !== origin) return reply(403);
  const step = await request.text();
  if (!Object.hasOwn(steps, step)) return reply(400);

  const month = new Date().toISOString().slice(0, 7);
  const transition = steps[step];
  const result = await env.VISITS
    .prepare(
      `INSERT INTO months (month, once, few, many, returned) VALUES (?, ?, ?, ?, ?) ` +
        `ON CONFLICT(month) DO UPDATE SET ${transition.update}`,
    )
    .bind(month, ...transition.initial)
    .run();
  if (result.meta.changes !== 1) throw new Error("Visit counter changed an unexpected number of rows.");
  await invalidateStatistics(new Request(new URL(visitsAddress, request.url)), context);
  return reply(204);
}

/** The same as in apps/web/src/infrastructure/cloud/firebase-client.ts. */
const projectId = "rdlearn-f57a1";
const metric = (name) => `metric.type="firestore.googleapis.com/${name}"`;

const base64url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

/** What went wrong, in words that are safe to show: never a part of the key or a text of Google. */
class QuotaError extends Error {}

/** Google names the cause with a constant such as SERVICE_DISABLED or IAM_PERMISSION_DENIED. */
async function failed(step, response) {
  const { error } = await response.json().catch(() => ({}));
  const cause = [error?.details?.find(({ reason }) => reason)?.reason, error?.status, error].find(
    (name) => typeof name === "string" && /^[A-Za-z_]{3,60}$/.test(name),
  );
  return new QuotaError([step, response.status, cause].filter(Boolean).join(" "));
}

function readKey(text) {
  let key;
  try {
    // A key copied from a text editor may have real line breaks inside its string.
    key = JSON.parse(text.replace(/-----BEGIN[^"]*/, (block) => block.replace(/\r?\n/g, "\\n")));
  } catch {
    throw new QuotaError("key is not JSON");
  }
  for (const field of ["client_email", "private_key", "project_id"]) {
    if (typeof key?.[field] !== "string") throw new QuotaError(`key has no ${field}`);
  }
  if (key.project_id !== projectId) throw new QuotaError("key of another project");
  return key;
}

/** A short-lived token that may only read statistics, whatever else the account is allowed. */
async function getToken(key, now) {
  const encode = (value) => base64url(new TextEncoder().encode(JSON.stringify(value)));
  const issuedAt = Math.floor(now / 1000);
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: key.client_email,
    scope: "https://www.googleapis.com/auth/monitoring.read",
    aud: "https://oauth2.googleapis.com/token",
    iat: issuedAt,
    exp: issuedAt + 600,
  })}`;
  const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  const pem = key.private_key.replace(/-----[^-]+-----|\s/g, "");
  const bytes = Uint8Array.from(atob(pem), (character) => character.charCodeAt(0));
  const privateKey = await crypto.subtle.importKey("pkcs8", bytes, algorithm, false, ["sign"]);
  const signature = await crypto.subtle.sign(algorithm, privateKey, new TextEncoder().encode(unsigned));
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${base64url(signature)}`,
    }),
  });
  if (!response.ok) throw await failed("token", response);
  return (await response.json()).access_token;
}

/** Google starts a new day of the quota at midnight in California. */
export function quotaDayStart(now) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    hourCycle: "h23",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(now);
  const [hours, minutes, seconds] = ["hour", "minute", "second"].map((type) =>
    Number(parts.find((part) => part.type === type).value),
  );
  return Math.floor(now / 1000) * 1000 - (hours * 3600 + minutes * 60 + seconds) * 1000;
}

const valueOf = ({ value }) => Number(value.int64Value ?? value.doubleValue ?? 0);

async function readQuota(key, now) {
  const token = await getToken(key, now);
  const list = async (name, start, extra = {}) => {
    const query = new URLSearchParams({
      filter: metric(name),
      "interval.startTime": new Date(start).toISOString(),
      "interval.endTime": new Date(now).toISOString(),
      ...extra,
    });
    const response = await fetch(
      `https://monitoring.googleapis.com/v3/projects/${key.project_id}/timeSeries?${query}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!response.ok) throw await failed("monitoring", response);
    return (await response.json()).timeSeries ?? [];
  };
  // Every series holds its own points; the newest one comes first.
  const countToday = async (name) => {
    const start = quotaDayStart(now);
    const series = await list(name, start, {
      "aggregation.alignmentPeriod": `${Math.max(60, Math.ceil((now - start) / 1000))}s`,
      "aggregation.perSeriesAligner": "ALIGN_SUM",
      "aggregation.crossSeriesReducer": "REDUCE_SUM",
    });
    return series.flatMap(({ points }) => points).reduce((sum, point) => sum + valueOf(point), 0);
  };
  const storedBytes = async () => {
    const series = await list("storage/data_and_index_storage_bytes", now - 3 * 24 * 3600 * 1000);
    return series.length ? series.reduce((sum, { points }) => sum + valueOf(points[0]), 0) : null;
  };
  const [reads, writes, deletes, bytes] = await Promise.all([
    countToday("document/read_count"),
    countToday("document/write_count"),
    countToday("document/delete_count"),
    storedBytes(),
  ]);
  return { reads, writes, deletes, bytes, asOf: now };
}

async function answerQuota(request, env, context) {
  if (request.method !== "GET") return reply(405);
  return cacheStatistics(request, context, async () => {
    if (!env.FIREBASE_USAGE_KEY) return reply(503);
    try {
      return reply(200, await readQuota(readKey(env.FIREBASE_USAGE_KEY), Date.now()));
    } catch (error) {
      const cause = error instanceof QuotaError ? error.message : `key or network: ${error.name}`;
      console.error(cause);
      return reply(502, { cause });
    }
  });
}

export default {
  async fetch(request, env, context) {
    const { pathname, origin } = new URL(request.url);
    if (pathname === visitsAddress) {
      try {
        return await answerVisits(request, env, origin, context);
      } catch (error) {
        console.error("Visit counter unavailable", error.name);
        return reply(503);
      }
    }
    if (pathname === quotaAddress) return answerQuota(request, env, context);
    return env.ASSETS.fetch(request);
  },
};
