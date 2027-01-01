// Requests every public address from ASP.NET and from the local Cloudflare Pages emulator and compares them.
// Needs `npm run build:static` and a Release build of RDLearn.sln with the same VITE_RUNNER_ORIGIN.
// With an address (`npm run verify:static-site -- https://rdlearn.pages.dev`) it checks that live site instead;
// the local build must come from the published commit.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { clientRoutes, staticSite, webDist } from "./static-site.mjs";

const apiAssembly = path.resolve(
  "src/RDLearn.Api/bin/Release/net11.0/RDLearn.Api.dll",
);
for (const file of [apiAssembly, path.join(staticSite, "_redirects")]) {
  if (!existsSync(file)) throw new Error(`Build it first: ${file}`);
}

const liveOrigin = process.argv[2] && new URL(process.argv[2]).origin;
const wranglerVersion = JSON.parse(
  readFileSync("package.json", "utf8"),
).scripts["preview:static"].match(/wrangler@[\d.]+/)[0];
const securityHeaders = [
  "content-security-policy",
  "x-content-type-options",
  "referrer-policy",
  "x-frame-options",
];

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

function start(command, options = {}) {
  const child = spawn(command, {
    shell: true,
    detached: process.platform !== "win32",
    ...options,
  });
  child.log = "";
  child.stdout.on("data", (data) => (child.log += data));
  child.stderr.on("data", (data) => (child.log += data));
  return child;
}

function stop(child) {
  if (child.exitCode !== null) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"]);
  } else {
    process.kill(-child.pid, "SIGTERM");
  }
}

async function waitFor(origin, child) {
  for (const deadline = Date.now() + 120_000; Date.now() < deadline;) {
    if (child.exitCode !== null) break;
    try {
      if ((await fetch(origin)).ok) return;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`${origin} did not start:\n${child.log}`);
}

function publicPaths() {
  const assetsDirectory = path.join(webDist, "assets");
  const names = (directory) => {
    const root = path.join(webDist, "content", directory);
    if (!existsSync(root)) return [];
    return readdirSync(root, { recursive: true })
      .map((name) => name.replaceAll("\\", "/"))
      .filter((name) => name.endsWith(".json"))
      .map((name) => name.slice(0, -".json".length));
  };
  const pages = readdirSync(webDist, { recursive: true })
    .map((name) => name.replaceAll("\\", "/"))
    .filter((name) => name.endsWith("index.html"))
    .map((name) => `/${name.replace(/\/?index\.html$/, "")}`);
  return {
    json: [
      "/api/v1/courses",
      "/api/v1/articles",
      "/api/v1/exercises",
      // The site keeps several exercises in one file, so /api/v1/exercises/:id exists only in ASP.NET.
      ...["courses", "lessons", "articles"].flatMap((kind) =>
        names(kind).map((name) => `/api/v1/${kind}/${name}`),
      ),
    ],
    pages: [...pages, ...clientRoutes, "/practice/cs-ex-001", "/check/csharp-basic/cs-module-01"],
    files: [
      "/robots.txt",
      "/sitemap.xml",
      "/favicon.svg",
      "/third-party-licenses.txt",
      ...readdirSync(assetsDirectory, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) =>
          `/assets/${path.relative(assetsDirectory, path.join(entry.parentPath, entry.name)).replaceAll("\\", "/")}`,
        ),
    ],
    missingPages: [
      "/unknown",
      "/learn/csharp-basic/unknown-lesson",
    ],
    missingData: [
      "/api/v1/unknown",
      "/api/v1/courses/unknown",
      "/api/v1/articles/unknown",
      "/api/v1/exercises/unknown",
      "/api/v1/lessons/csharp-basic/unknown",
      "/api/v1/lessons/unknown/first-output",
      "/assets/unknown.js",
    ],
  };
}

const apiPort = await freePort();
const staticPort = await freePort();
const apiOrigin = `http://127.0.0.1:${apiPort}`;
const staticOrigin = liveOrigin ?? `http://127.0.0.1:${staticPort}`;
const servers = [];
const get = (origin, url) => fetch(origin + url, { redirect: "manual" });
/** The hosts prefer different but equally valid names for JavaScript and XML. */
const type = (response) =>
  response.headers
    .get("content-type")
    ?.split(";")[0]
    .replace("application/javascript", "text/javascript")
    .replace("application/xml", "text/xml");

try {
  servers.push(
    start(
      `dotnet "${apiAssembly}" --urls ${apiOrigin} --webroot "${webDist}"`,
      { cwd: path.dirname(apiAssembly) },
    ),
  );
  if (!liveOrigin) {
    servers.push(
      start(
        `npx --yes ${wranglerVersion} pages dev "${staticSite}" --ip 127.0.0.1 --port ${staticPort}`,
        { env: { ...process.env, WRANGLER_SEND_METRICS: "false" } },
      ),
    );
    await waitFor(staticOrigin, servers[1]);
  }
  await waitFor(apiOrigin, servers[0]);

  const { json, pages, files, missingPages, missingData } = publicPaths();
  assert.ok(json.length > 4 && pages.length > clientRoutes.length + 1);
  const failures = [];
  const compare = async (url, status, { body, contentType }) => {
    const [api, site] = await Promise.all([
      get(apiOrigin, url),
      get(staticOrigin, url),
    ]);
    const [apiBody, markedBody] = await Promise.all([api.text(), site.text()]);
    // Only the published pages know that exercises share files.
    const siteBody = markedBody.replace(/<meta name="exercise-packs"[^>]*>/, "");
    try {
      assert.equal(api.status, status, "ASP.NET status");
      assert.equal(site.status, status, "static status");
      if (contentType) assert.equal(type(site), type(api), "content type");
      if (body) assert.ok(siteBody === apiBody, "the bodies differ");
      else
        assert.ok(!siteBody.includes('id="root"'), "the site shell was served");
      for (const name of securityHeaders)
        assert.equal(site.headers.get(name), api.headers.get(name), name);
    } catch (error) {
      failures.push(`${url}: ${error.message}`);
    }
  };

  const same = { body: true, contentType: true };
  for (const url of json) await compare(url, 200, same);
  for (const url of pages) await compare(url, 200, same);
  for (const url of files) await compare(url, 200, same);
  for (const url of missingPages) await compare(url, 404, same);
  for (const url of missingData) await compare(url, 404, {});

  // Returning visitors must not download unchanged files again.
  const etag = (await get(staticOrigin, files.at(-1))).headers.get("etag");
  const repeated = await fetch(staticOrigin + files.at(-1), {
    headers: { "if-none-match": etag ?? "" },
  });
  if (repeated.status !== 304)
    failures.push(`${files.at(-1)}: got ${repeated.status} instead of 304`);

  // ASP.NET answers a trailing slash directly; Pages redirects it to the address without the slash.
  for (const url of ["/learn/", "/learn/csharp-basic/", "/settings/"]) {
    const response = await get(staticOrigin, url);
    const location = response.headers.get("location");
    if (response.status !== 308 || location !== url.slice(0, -1))
      failures.push(`${url}: got ${response.status} ${location}`);
  }

  if (failures.length > 0) {
    console.error(failures.join("\n"));
    process.exitCode = 1;
  } else {
    console.log(
      `Static site matches ASP.NET: ${json.length} JSON, ${pages.length} pages, ${files.length} files, ${missingPages.length + missingData.length} missing addresses.`,
    );
  }
} finally {
  servers.forEach(stop);
}
