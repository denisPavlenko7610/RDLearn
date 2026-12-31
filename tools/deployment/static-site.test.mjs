import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { findPack } from "../../apps/web/src/learning/content/exercise-packs.ts";
import { buildStaticSite, clientRoutes } from "./static-site.mjs";

test("client routes match the ASP.NET host", () => {
  const program = readFileSync(
    new URL("../../src/RDLearn.Api/Program.cs", import.meta.url),
    "utf8",
  );
  const list = program.match(
    /foreach \((?:var|string) clientRoute in new\[\]\s*\{([^}]*)\}/,
  );
  assert.ok(list, "The client route list was not found in Program.cs.");
  assert.deepEqual(
    [...list[1].matchAll(/"([^"]+)"/g)].map(([, route]) => route),
    clientRoutes,
  );
});

test("exercises share a fixed number of files that the pages know how to find", (t) => {
  const directory = mkdtempSync(path.join(os.tmpdir(), "rdlearn-static-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const source = path.join(directory, "source");
  const target = path.join(directory, "target");
  mkdirSync(path.join(source, "content", "exercises"), { recursive: true });
  writeFileSync(path.join(source, "index.html"), "<title>web</title>");
  const ids = Array.from({ length: 1000 }, (_, index) => `cs-ex-${index}`);
  for (const id of ids) {
    writeFileSync(
      path.join(source, "content", "exercises", `${id}.json`),
      JSON.stringify({ id }),
    );
  }

  buildStaticSite(source, target);

  // Lessons and their assets must remain static even when the daily Worker quota is exhausted.
  assert.deepEqual(JSON.parse(readFileSync(path.join(target, "_routes.json"), "utf8")).include.sort(), [
    "/api/v1/cloud-usage",
    "/api/v1/visits",
  ]);
  const packs = path.join(target, "content", "exercises");
  const shell = readFileSync(path.join(target, "playground.html"), "utf8");
  const count = Number(shell.match(/name="exercise-packs" content="(\d+)"/)[1]);
  assert.ok(readdirSync(packs).length <= count);
  for (const id of ids) {
    const pack = JSON.parse(readFileSync(path.join(packs, `${findPack(id, count)}.json`), "utf8"));
    assert.deepEqual(pack[id], { id });
  }
  const sizes = readdirSync(packs).map((name) => Object.keys(JSON.parse(readFileSync(path.join(packs, name), "utf8"))).length);
  assert.ok(Math.max(...sizes) < 20, `the largest pack holds ${Math.max(...sizes)} exercises`);
});

test("nested pages become extensionless files and unknown paths get a 404 page", (t) => {
  const directory = mkdtempSync(path.join(os.tmpdir(), "rdlearn-static-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const source = path.join(directory, "source");
  const target = path.join(directory, "target");
  const write = (name, content) => {
    mkdirSync(path.dirname(path.join(source, name)), { recursive: true });
    writeFileSync(path.join(source, name), content);
  };
  const read = (name) => readFileSync(path.join(target, name), "utf8");
  write("index.html", "shell");
  write("learn/index.html", "catalog");
  write("learn/course/index.html", "course");
  write("learn/course/lesson/index.html", "lesson");
  write("content/courses/c1.json", '{"id":"c1","modules":[{"id":"m1"}]}');

  mkdirSync(target);
  writeFileSync(path.join(target, "stale.html"), "old");
  buildStaticSite(source, target);

  assert.equal(read("index.html"), "shell");
  assert.equal(read("learn.html"), "catalog");
  assert.equal(read("learn/course.html"), "course");
  assert.equal(read("learn/course/lesson.html"), "lesson");
  assert.equal(existsSync(path.join(target, "learn/index.html")), false);
  assert.equal(existsSync(path.join(target, "stale.html")), false);
  assert.match(read("_redirects"), /^\/practice\/\* \/playground 200$/m);
  assert.match(read("_redirects"), /^\/check\/\* \/playground 200$/m);
  for (const route of clientRoutes)
    assert.equal(read(`${route}.html`), "shell");
  assert.equal(read("404.html"), "shell");
  assert.doesNotMatch(read("api/404.html"), /shell/);
  assert.doesNotMatch(read("assets/404.html"), /shell/);
});

test("/support is published only with a Donatello address", (t) => {
  for (const [url, published] of [
    ["", false],
    ["https://donatello.to/example", true],
  ]) {
    const root = mkdtempSync(path.join(os.tmpdir(), "rdlearn-support-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const source = path.join(root, "dist");
    const target = path.join(root, "site");
    mkdirSync(source, { recursive: true });
    writeFileSync(path.join(source, "index.html"), "shell");
    writeFileSync(path.join(source, "support.json"), JSON.stringify({ url }));

    buildStaticSite(source, target);

    assert.equal(existsSync(path.join(target, "support.html")), published);
  }
});
