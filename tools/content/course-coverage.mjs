import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { courseDirectories } from "./courses.ts";

const visibleStatuses = new Set(["review", "published"]);

export async function collectCourseCoverage({
  root = path.join(process.cwd(), "content", "courses"),
  directories = courseDirectories,
} = {}) {
  return Promise.all(
    directories.map(async (directory) => {
      const courseRoot = path.join(root, directory);
      const course = JSON.parse(await readFile(path.join(courseRoot, "course.json"), "utf8"));
      const entries = await readdir(courseRoot, { recursive: true, withFileTypes: true });
      const lessons = await Promise.all(
        entries
          .filter((entry) => entry.isFile() && entry.name === "lesson.json")
          .map(async (entry) => {
            const file = path.join(entry.parentPath, entry.name);
            return JSON.parse(await readFile(file, "utf8"));
          }),
      );
      const visibleLessons = lessons
        .filter((lesson) => visibleStatuses.has(lesson.status))
        .sort((left, right) => left.id.localeCompare(right.id));
      const withoutPractice = visibleLessons
        .filter((lesson) => !Array.isArray(lesson.exerciseIds) || lesson.exerciseIds.length === 0)
        .map(({ id, title }) => ({ id, title }));

      return {
        id: course.id,
        title: course.title,
        visibleLessons: visibleLessons.length,
        withPractice: visibleLessons.length - withoutPractice.length,
        withoutPractice,
      };
    }),
  );
}

function formatNumber(value) {
  return value.toLocaleString("ru-RU");
}

function formatTitle(value) {
  return value.replaceAll("|", "\\|").replaceAll(/\r?\n/g, " ");
}

export function formatCourseCoverage(courses) {
  const missing = courses.flatMap(({ id, withoutPractice }) =>
    withoutPractice.map((lesson) => `- ${id}/${lesson.id} — ${formatTitle(lesson.title)}`),
  );
  const rows = courses.map(({ id, title, visibleLessons, withPractice, withoutPractice }) => {
    const coverage =
      visibleLessons === 0 ? "—" : `${Math.round((withPractice / visibleLessons) * 100)}%`;
    return `| ${formatTitle(title)} (${id}) | ${formatNumber(visibleLessons)} | ${formatNumber(withPractice)} | ${formatNumber(withoutPractice.length)} | ${coverage} |`;
  });

  return [
    "### Покрытие видимых уроков связанными заданиями",
    "",
    "| Курс | Видимые уроки | С заданиями | Без заданий | Покрытие |",
    "| --- | ---: | ---: | ---: | ---: |",
    ...rows,
    "",
    "Уроки без связанных заданий:",
    ...(missing.length > 0 ? missing : ["- Нет."]),
    "",
    "Отчёт считает практикой непустой `exerciseIds` в `lesson.json`; проектные задания без такой связи требуют ручной интерпретации.",
  ].join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const courses = await collectCourseCoverage();
  process.stdout.write(`${formatCourseCoverage(courses)}\n`);
}