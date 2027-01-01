import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  cspOrigin,
  livePageSecurityHeaders,
  pagesHeaders,
  runnerSecurityHeaders,
  webSecurityHeaders,
  versionedViteAssets,
} from "./vite-headers.ts";

test("CSP origins accept only canonical HTTP(S) origins", () => {
  assert.equal(cspOrigin(undefined, "VITE_RUNNER_ORIGIN"), "'none'");
  assert.equal(
    cspOrigin("https://runner.example.test", "VITE_RUNNER_ORIGIN"),
    "https://runner.example.test",
  );
  assert.equal(
    cspOrigin("http://[::1]:4174", "VITE_APP_ORIGIN"),
    "http://[::1]:4174",
  );

  for (const origin of [
    "https://runner.example.test/",
    "https://runner.example.test/path",
    "https://user@runner.example.test",
    "javascript:alert(1)",
    "//runner.example.test",
  ]) {
    assert.throws(
      () => cspOrigin(origin, "VITE_RUNNER_ORIGIN"),
      /canonical HTTP\(S\) origin/,
    );
  }
});

test("web CSP allows only the configured runner frame and applies security headers", () => {
  assert.deepEqual(webSecurityHeaders("https://runner.example.test"), {
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self' https://apis.google.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com; frame-src https://runner.example.test https://rdlearn-f57a1.firebaseapp.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
  });
});

test("the visit counter adds exactly its two addresses", () => {
  const plain = webSecurityHeaders("'none'")["Content-Security-Policy"];
  const counted = webSecurityHeaders("'none'", {
    scriptUrl: "https://cloud.umami.is/script.js",
    collectUrl: "https://gateway.umami.is/api/send",
  })["Content-Security-Policy"];
  assert.doesNotMatch(plain, /umami/);
  assert.equal(
    counted
      .replace(" https://cloud.umami.is/script.js;", ";")
      .replace(" https://gateway.umami.is/api/send;", ";"),
    plain,
  );
});

test("ASP.NET sends the same Firebase sources as the static build", () => {
  const program = readFileSync(
    new URL("../../src/RDLearn.Api/Program.cs", import.meta.url),
    "utf8",
  );
  const policy = webSecurityHeaders("'none'")["Content-Security-Policy"];
  const sources = policy.match(/https:\/\/[^\s;]+/g);
  assert.equal(sources.length, 5);
  for (const source of sources) assert.ok(program.includes(source), source);
  assert.match(policy, /frame-src https:\/\/rdlearn-f57a1\.firebaseapp\.com;/);
});

test("runner CSP permits WASM and framing only by the configured app", () => {
  assert.deepEqual(runnerSecurityHeaders("https://app.example.test"), {
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors https://app.example.test",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
});

test("Pages plugin emits the configured headers file", () => {
  const expectedHeaders = webSecurityHeaders("https://runner.example.test");
  const plugin = pagesHeaders(expectedHeaders);
  let emittedFile;

  plugin.generateBundle.call({
    emitFile(file) {
      emittedFile = file;
    },
  });

  assert.equal(emittedFile.fileName, "_headers");
  assert.equal(
    emittedFile.source,
    [
      "/*",
      ...Object.entries(expectedHeaders).map(
        ([name, value]) => `  ${name}: ${value}`,
      ),
      "",
    ].join("\n"),
  );
});

test("the live page gets its own policy instead of the common one", () => {
  const headers = runnerSecurityHeaders("https://app.example.test");
  const live = livePageSecurityHeaders("https://app.example.test");
  const policy = live["Content-Security-Policy"];
  // Without an origin the learner's code reaches neither the runner's storage nor the network.
  assert.match(policy, /sandbox allow-scripts allow-forms$/);
  assert.match(policy, /default-src 'none'/);
  assert.doesNotMatch(policy, /allow-same-origin|connect-src/);
  assert.match(policy, /frame-ancestors https:\/\/app\.example\.test;/);

  let source;
  pagesHeaders(headers, [], { "/live/*": live }).generateBundle.call({ emitFile: (file) => (source = file.source) });
  assert.ok(source.includes(`/live/*\n  ! Content-Security-Policy\n  Content-Security-Policy: ${policy}\n`), source);
});

test("web pages revalidate HTML and cache the isolated hashed asset directory immutably", () => {
  const headers = {
    ...webSecurityHeaders("https://runner.example.test"),
    "Cache-Control": "no-cache",
  };
  const versionedAssets = versionedViteAssets("assets/immutable");
  assert.deepEqual(versionedAssets, {
    cachePath: "/assets/immutable/*",
    output: {
      entryFileNames: "assets/immutable/[name]-[hash].js",
      chunkFileNames: "assets/immutable/[name]-[hash].js",
      assetFileNames: "assets/immutable/[name]-[hash][extname]",
    },
  });

  let source;
  pagesHeaders(headers, [versionedAssets.cachePath]).generateBundle.call({
    emitFile: (file) => (source = file.source),
  });

  assert.match(source, /\/\*\n(?:  .*\n)*  Cache-Control: no-cache/);
  assert.match(
    source,
    /\/assets\/immutable\/\*\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable/,
  );
  assert.doesNotMatch(source, /\/assets\/\*\n/);
  assert.ok(source.split("\n").filter((line) => line && !line.startsWith(" ")).length < 100);
});
