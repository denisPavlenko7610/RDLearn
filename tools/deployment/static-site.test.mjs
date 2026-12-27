import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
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

test("redirects legacy lesson addresses to their readable slugs", (t) => {
  const directory = mkdtempSync(path.join(os.tmpdir(), "rdlearn-static-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const source = path.join(directory, "source");
  const target = path.join(directory, "target");
  mkdirSync(path.join(source, "content", "courses"), { recursive: true });
  writeFileSync(path.join(source, "index.html"), "shell");
  writeFileSync(
    path.join(source, "content", "courses", "c1.json"),
    JSON.stringify({
      id: "c1",
      modules: [
        {
          id: "m1",
          lessons: [{ id: "cs-lesson-001", slug: "first-output" }],
        },
      ],
    }),
  );

  buildStaticSite(source, target);

  assert.match(
    readFileSync(path.join(target, "_redirects"), "utf8"),
    /^\/learn\/c1\/cs-lesson-001 \/learn\/c1\/first-output 301$/m,
  );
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
  assert.equal(read("check/c1/m1.html"), "shell");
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
