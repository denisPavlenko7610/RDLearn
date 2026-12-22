import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cspOrigin,
  pagesHeaders,
  runnerSecurityHeaders,
  webSecurityHeaders,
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
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-src https://runner.example.test; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
  });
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
