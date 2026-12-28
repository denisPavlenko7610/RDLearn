// Turns apps/web/dist into a site that Cloudflare Pages can serve without ASP.NET (ADR-012).
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
export const webDist = path.join(root, "apps/web/dist");
export const staticSite = path.join(root, "dist/static-site");
const visitsWorker = path.join(root, "tools/deployment/pages/visits-worker.js");

/** Pages without generated HTML of their own; must match the list in Program.cs. */
export const clientRoutes = [
  "/start",
  "/practice",
  "/playground",
  "/progress",
  "/bookmarks",
  "/review",
  "/settings",
  "/projects",
  "/about",
  "/privacy",
  "/licenses",
];

/** /support exists only when the build carries a Donatello address. */
function supportRoutes(source) {
  const file = path.join(source, "support.json");
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, "utf8")).url ? ["/support"] : [];
}

/** The same content paths as in ASP.NET, answered with the prebuilt JSON. */
const redirects = `/api/v1/courses /content/courses.json 200
/api/v1/exercises /content/exercises.json 200
/api/v1/courses/:id /content/courses/:id.json 200
/api/v1/lessons/:course/:lesson /content/lessons/:course/:lesson.json 200
/api/v1/exercises/:id /content/exercises/:id.json 200
`;

function legacyLessonRedirects(source) {
  const courses = path.join(source, "content", "courses");
  if (!existsSync(courses)) return [];

  return readdirSync(courses)
    .filter((name) => name.endsWith(".json"))
    .flatMap((name) => {
      const course = JSON.parse(readFileSync(path.join(courses, name), "utf8"));
      return course.modules.flatMap((module) =>
        (module.lessons ?? [])
          .filter(({ id, slug }) => id !== slug)
          .map(
            ({ id, slug }) =>
              `/learn/${course.id}/${id} /learn/${course.id}/${slug} 301`,
          ),
      );
    });
}

const plainNotFound = "<!doctype html><title>404</title><p>Not found</p>\n";

export function buildStaticSite(source = webDist, target = staticSite) {
  const shellPath = path.join(source, "index.html");
  if (!existsSync(shellPath)) {
    throw new Error("Build apps/web first: its index.html is missing.");
  }
  const shell = readFileSync(shellPath, "utf8");
  rmSync(target, { recursive: true, force: true });
  cpSync(source, target, { recursive: true });

  // Pages answers /learn with learn.html, but redirects it to /learn/ when only learn/index.html exists.
  for (const entry of readdirSync(target, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile() || entry.name !== "index.html") continue;
    if (path.resolve(entry.parentPath) === path.resolve(target)) continue;
    renameSync(
      path.join(entry.parentPath, entry.name),
      `${entry.parentPath}.html`,
    );
  }

  for (const route of [...clientRoutes, ...supportRoutes(source)]) {
    writeFileSync(path.join(target, `${route}.html`), shell);
  }

  // «Уже знаю» has one address per module, so its shells follow the published courses.
  const courses = path.join(source, "content", "courses");
  for (const file of existsSync(courses) ? readdirSync(courses) : []) {
    const course = JSON.parse(readFileSync(path.join(courses, file), "utf8"));
    mkdirSync(path.join(target, "check", course.id), { recursive: true });
    for (const module of course.modules) {
      writeFileSync(
        path.join(target, "check", course.id, `${module.id}.html`),
        shell,
      );
    }
  }

  // The visit counter (ADR-019). Every other address stays a free static request.
  cpSync(visitsWorker, path.join(target, "_worker.js"));
  writeFileSync(
    path.join(target, "_routes.json"),
    JSON.stringify({ version: 1, include: ["/api/v1/visits"], exclude: [] }),
  );

  // A root 404.html also turns off the Pages fallback that answers unknown paths with 200.
  writeFileSync(path.join(target, "404.html"), shell);
  for (const directory of ["api", "assets", "content"]) {
    mkdirSync(path.join(target, directory), { recursive: true });
    writeFileSync(path.join(target, directory, "404.html"), plainNotFound);
  }
  writeFileSync(
    path.join(target, "_redirects"),
    [...legacyLessonRedirects(source), redirects.trimEnd()].join("\n") + "\n",
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  buildStaticSite();
  console.log(`Static site: ${path.relative(root, staticSite)}`);
}
