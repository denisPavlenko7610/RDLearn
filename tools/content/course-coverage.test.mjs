import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { collectCourseCoverage, formatCourseCoverage } from "./course-coverage.mjs";

test("reports visible lessons without practice while excluding drafts and archived lessons", async (context) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "rdlearn-course-coverage-"));
  context.after(() => rm(root, { recursive: true, force: true }));

  const courseRoot = path.join(root, "fixture");
  await mkdir(courseRoot, { recursive: true });
  await writeFile(
    path.join(courseRoot, "course.json"),
    JSON.stringify({ id: "fixture-course", title: "Пробный курс" }),
  );

  const lessons = [
    { id: "with-practice", status: "published", exerciseIds: ["exercise-1"] },
    { id: "review-without-practice", status: "review", exerciseIds: [] },
    { id: "published-without-practice", status: "published", exerciseIds: [] },
    { id: "draft-without-practice", status: "draft", exerciseIds: [] },
    { id: "archived-without-practice", status: "archived", exerciseIds: [] },
  ];
  for (const lesson of lessons) {
    const folder = path.join(courseRoot, "module", lesson.id);
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, "lesson.json"), JSON.stringify({ ...lesson, title: lesson.id }));
  }

  const report = await collectCourseCoverage({ root, directories: ["fixture"] });

  assert.deepEqual(report, [
    {
      id: "fixture-course",
      title: "Пробный курс",
      visibleLessons: 3,
      withPractice: 1,
      withoutPractice: [
        { id: "published-without-practice", title: "published-without-practice" },
        { id: "review-without-practice", title: "review-without-practice" },
      ],
    },
  ]);

  const output = formatCourseCoverage(report);
  assert.match(output, /Пробный курс \(fixture-course\).*3.*1.*2.*33%/);
  assert.match(output, /fixture-course\/published-without-practice/);
  assert.match(output, /fixture-course\/review-without-practice/);
  assert.doesNotMatch(output, /draft-without-practice|archived-without-practice/);
});