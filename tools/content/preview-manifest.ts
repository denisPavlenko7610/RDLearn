import { readFileSync } from "node:fs";
import type { Plugin } from "vite";

const courseRoot = new URL(
  "../../content/courses/csharp/basic/",
  import.meta.url,
);

export function generateAssets(): Map<string, string> {
  const course = JSON.parse(
    readFileSync(new URL("course.json", courseRoot), "utf8"),
  );
  const lessonRoot = new URL("cs-lesson-001/", courseRoot);
  const lesson = JSON.parse(
    readFileSync(new URL("lesson.json", lessonRoot), "utf8"),
  );
  const module = course.modules.find(
    (item: { id: string; lessonIds: string[] }) =>
      item.id === lesson.moduleId && item.lessonIds.includes(lesson.id),
  );
  if (lesson.courseId !== course.id || !module) {
    throw new Error(
      "The preview lesson must belong to the selected course and module.",
    );
  }

  const exerciseLinks: {
    id: string;
    title: string;
    revision: number;
    language: "csharp";
    difficulty: "easy" | "medium" | "hard";
  }[] = [];
  const exerciseAssets: Record<string, unknown>[] = [];
  const searchItems: Record<string, unknown>[] = [];
  const assets = new Map<string, string>();
  for (const id of lesson.exerciseIds as string[]) {
    const exercise = JSON.parse(
      readFileSync(new URL(id + ".json", lessonRoot), "utf8"),
    );
    if (
      exercise.id !== id ||
      exercise.language !== "csharp" ||
      exercise.kind !== "ConsoleOutput" ||
      !exercise.tests.length
    ) {
      throw new Error("Unsupported lesson preview exercise: " + id);
    }

    const {
      revision,
      title,
      statement,
      starterCode,
      tests,
      hints,
      solution,
      difficulty,
    } = exercise;
    const language = exercise.language as "csharp";
    exerciseLinks.push({ id, title, revision, language, difficulty });
    searchItems.push({
      type: "exercise",
      id,
      locale: exercise.locale,
      revision,
      title,
      text: `${course.title}\n${module.title}\n${lesson.title}\n${title}\n${statement}`,
      tags: lesson.tags,
      language,
      difficulty,
      url: `/practice/${id}`,
    });
    exerciseAssets.push({
      schemaVersion: 1,
      id,
      revision,
      title,
      statement,
      starterCode,
      tests,
      hints,
      solution,
      language,
      difficulty,
      courseId: course.id,
      lessonSlug: lesson.slug,
    });
  }

  const moduleExercises = exerciseLinks.map(({ id, revision }) => ({
    id,
    revision,
  }));
  for (const exercise of exerciseAssets) {
    const id = exercise.id as string;
    assets.set(
      "content/exercises/" + id + ".json",
      JSON.stringify({
        ...exercise,
        module: { id: module.id, exercises: moduleExercises },
      }),
    );
  }

  const { id, slug, revision, title, status, body } = lesson;
  const markdown = readFileSync(new URL(body, lessonRoot), "utf8");
  assets.set(
    "content/lessons/" + course.id + "/" + slug + ".json",
    JSON.stringify({
      schemaVersion: 1,
      id,
      slug,
      revision,
      title,
      status,
      course: { id: course.id, title: course.title },
      markdown,
      exercises: exerciseLinks,
    }),
  );
  const courseSummary = {
    id: course.id,
    title: course.title,
    description:
      "Первый вывод, переменные, условия, циклы, методы и классы на C#.",
    availability: "preview",
  };
  const searchIndex = {
    schemaVersion: 1,
    items: [
      {
        type: "course",
        id: course.id,
        locale: course.locale,
        title: course.title,
        text: `${course.title}\n${courseSummary.description}`,
        tags: [],
        url: `/learn/${course.id}`,
      },
      {
        type: "lesson",
        id,
        locale: lesson.locale,
        revision,
        title,
        text: `${course.title}\n${module.title}\n${title}\n${markdown}`,
        tags: lesson.tags,
        url: `/learn/${course.id}/${slug}`,
      },
      ...searchItems,
    ],
  };
  const coursePackage = {
    ...courseSummary,
    prerequisites: course.prerequisites,
    modules: [
      {
        id: module.id,
        title: module.title,
        lessons: [{ id, slug, title, exercises: exerciseLinks }],
      },
    ],
  };
  assets.set(
    "content/courses.json",
    JSON.stringify({ schemaVersion: 1, courses: [courseSummary] }),
  );
  assets.set(
    "content/courses/" + course.id + ".json",
    JSON.stringify({ schemaVersion: 1, ...coursePackage }),
  );
  assets.set(
    "content/exercises.json",
    JSON.stringify({ schemaVersion: 1, exercises: exerciseLinks }),
  );
  assets.set("content/search-index.json", JSON.stringify(searchIndex));
  return assets;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

function markdownText(markdown: string): string {
  return markdown
    .replace(/```[^\n]*\n([\s\S]*?)```/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s{0,3}>\s?/gm, "")
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, "")
    .replace(/[*_~]{1,3}/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function paragraphs(text: string): string {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, " ")}</p>`)
    .join("");
}

function coursePrerequisites(prerequisites: string[] | undefined): string {
  const content =
    prerequisites === undefined
      ? "<p>Предварительные требования не указаны.</p>"
      : prerequisites.length === 0
        ? "<p>Предварительные знания не требуются.</p>"
        : `<ul>${prerequisites.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
  return `<section aria-labelledby="course-prerequisites-title"><h2 id="course-prerequisites-title">Перед началом курса</h2>${content}</section>`;
}

function staticPage(
  indexHtml: string,
  title: string,
  description: string,
  content: string,
): string {
  const rootPlaceholder = /<div\s+id=(?:"root"|'root')\s*><\/div>/i;
  if (!rootPlaceholder.test(indexHtml)) {
    throw new Error("The web index must contain an empty #root element.");
  }

  const titleTag = `<title>${escapeHtml(title)}</title>`;
  const descriptionTag = `<meta name="description" content="${escapeHtml(description)}" />`;
  let html = indexHtml;
  const titlePattern = /<title\b[^>]*>[\s\S]*?<\/title>/i;
  const descriptionPattern =
    /<meta\b(?=[^>]*\bname=["']description["'])[^>]*>/i;

  html = titlePattern.test(html)
    ? html.replace(titlePattern, titleTag)
    : html.replace(/<\/head>/i, `${titleTag}</head>`);
  html = descriptionPattern.test(html)
    ? html.replace(descriptionPattern, descriptionTag)
    : html.replace(/<\/head>/i, `${descriptionTag}</head>`);

  return html.replace(
    rootPlaceholder,
    `<div id="root"><main class="lesson-preview"><h1>${escapeHtml(title)}</h1>${content}</main></div>`,
  );
}

function descriptionText(value: string): string {
  const text = markdownText(value).replace(/\s+/g, " ");
  return text.length <= 160 ? text : `${text.slice(0, 157).trimEnd()}…`;
}

function readJsonAsset<T>(assets: Map<string, string>, path: string): T {
  const asset = assets.get(path);
  if (asset === undefined) throw new Error(`Missing preview asset: ${path}`);
  return JSON.parse(asset) as T;
}

export function generateStaticPages(
  indexHtml: string,
  assets: Map<string, string> = generateAssets(),
): Map<string, string> {
  const courseIndex = readJsonAsset<{
    courses: { id: string; title: string; description: string }[];
  }>(assets, "content/courses.json");
  const exerciseIndex = readJsonAsset<{
    exercises: { id: string; title: string; language: string }[];
  }>(assets, "content/exercises.json");
  const pages = new Map<string, string>();

  pages.set(
    "learn/index.html",
    staticPage(
      indexHtml,
      "Каталог курсов по программированию — RDLearn",
      "Выберите курс RDLearn и изучайте программирование шаг за шагом.",
      courseIndex.courses
        .map(
          (course) =>
            `<article><h2><a href="/learn/${escapeHtml(course.id)}">${escapeHtml(course.title)}</a></h2>${paragraphs(course.description)}</article>`,
        )
        .join(""),
    ),
  );

  for (const summary of courseIndex.courses) {
    const course = readJsonAsset<{
      id: string;
      title: string;
      description: string;
      prerequisites?: string[];
      modules: {
        title: string;
        lessons: { id: string; slug: string; title: string }[];
      }[];
    }>(assets, `content/courses/${summary.id}.json`);
    const courseContent = [
      paragraphs(course.description),
      coursePrerequisites(course.prerequisites),
      ...course.modules.map(
        (module) =>
          `<section><h2>${escapeHtml(module.title)}</h2><ul>${module.lessons
            .map(
              (lesson) =>
                `<li><a href="/learn/${escapeHtml(course.id)}/${escapeHtml(lesson.slug)}">${escapeHtml(lesson.title)}</a></li>`,
            )
            .join("")}</ul></section>`,
      ),
    ].join("");
    pages.set(
      `learn/${course.id}/index.html`,
      staticPage(
        indexHtml,
        `${course.title} — курс RDLearn`,
        descriptionText(`${course.title}. ${course.description}`),
        courseContent,
      ),
    );

    for (const module of course.modules) {
      for (const lessonLink of module.lessons) {
        const lesson = readJsonAsset<{
          id: string;
          slug: string;
          title: string;
          markdown: string;
          exercises: { id: string; title: string }[];
        }>(assets, `content/lessons/${course.id}/${lessonLink.slug}.json`);
        const lessonContent = [
          paragraphs(markdownText(lesson.markdown)),
          lesson.exercises.length
            ? `<h2>Практика</h2><ul>${lesson.exercises
                .map(
                  (exercise) =>
                    `<li><a href="/practice/${escapeHtml(exercise.id)}">${escapeHtml(exercise.title)}</a></li>`,
                )
                .join("")}</ul>`
            : "",
        ].join("");
        pages.set(
          `learn/${course.id}/${lesson.slug}/index.html`,
          staticPage(
            indexHtml,
            `${lesson.title} — урок курса ${course.title} | RDLearn`,
            descriptionText(
              `Урок «${lesson.title}» курса «${course.title}». ${markdownText(lesson.markdown)}`,
            ),
            lessonContent,
          ),
        );
      }
    }
  }

  pages.set(
    "practice/index.html",
    staticPage(
      indexHtml,
      "Практические задания по программированию — RDLearn",
      "Выберите задание, напишите код и проверьте решение в браузере на RDLearn.",
      exerciseIndex.exercises
        .map(
          (exercise) =>
            `<article><h2><a href="/practice/${escapeHtml(exercise.id)}">${escapeHtml(exercise.title)}</a></h2><p>${escapeHtml(exercise.language)}</p></article>`,
        )
        .join(""),
    ),
  );

  for (const exerciseLink of exerciseIndex.exercises) {
    const exercise = readJsonAsset<{
      id: string;
      title: string;
      statement: string;
      language: string;
    }>(assets, `content/exercises/${exerciseLink.id}.json`);
    pages.set(
      `practice/${exercise.id}/index.html`,
      staticPage(
        indexHtml,
        `${exercise.title} — практическое задание | RDLearn`,
        descriptionText(
          `Задание «${exercise.title}» на языке ${exercise.language}: ${exercise.statement}`,
        ),
        paragraphs(exercise.statement),
      ),
    );
  }

  return pages;
}

export function generateSeoFiles(
  pages: ReadonlyMap<string, string>,
  siteOrigin: string,
): Map<string, string> {
  const parsedOrigin = new URL(siteOrigin);
  if (
    parsedOrigin.protocol !== "https:" ||
    parsedOrigin.origin !== siteOrigin
  ) {
    throw new Error("The site URL must be a canonical HTTPS origin.");
  }

  const pagePaths = [
    "/",
    ...[...pages.keys()].map(
      (fileName) => `/${fileName.replace(/\/index\.html$/, "")}`,
    ),
  ].sort((left, right) => left.localeCompare(right, "en"));
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...pagePaths.map(
      (path) =>
        `  <url><loc>${escapeXml(new URL(path, siteOrigin).href)}</loc></url>`,
    ),
    "</urlset>",
    "",
  ].join("\n");
  const robots = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /openapi/",
    "Disallow: /progress",
    "Disallow: /bookmarks",
    "Disallow: /settings",
    "Disallow: /playground",
    `Sitemap: ${siteOrigin}/sitemap.xml`,
    "",
  ].join("\n");

  return new Map([
    ["sitemap.xml", sitemap],
    ["robots.txt", robots],
  ]);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function lessonPreviewManifest(
  siteOrigin = "https://rdlearn.onrender.com",
): Plugin {
  return {
    name: "rdlearn-lesson-preview",
    configureServer(server) {
      server.middlewares.use("/content", (request, response, next) => {
        const path = "content" + request.url?.split("?")[0];
        const asset = generateAssets().get(path);
        if (asset === undefined) return next();
        response.setHeader("Content-Type", "application/json; charset=utf-8");
        response.end(asset);
      });
    },
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        const indexHtml = bundle["index.html"];
        if (
          !indexHtml ||
          indexHtml.type !== "asset" ||
          typeof indexHtml.source !== "string"
        ) {
          throw new Error(
            "The Vite build must emit index.html as a text asset.",
          );
        }

        const assets = generateAssets();
        for (const [fileName, source] of assets) {
          this.emitFile({ type: "asset", fileName, source });
        }
        const pages = generateStaticPages(indexHtml.source, assets);
        for (const [fileName, source] of pages) {
          this.emitFile({ type: "asset", fileName, source });
        }
        for (const [fileName, source] of generateSeoFiles(pages, siteOrigin)) {
          this.emitFile({ type: "asset", fileName, source });
        }
      },
    },
  };
}
