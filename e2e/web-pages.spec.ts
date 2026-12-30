import { readdirSync, readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { expect, test, type Page } from "@playwright/test";
import { findLivePageKind } from "../apps/web/src/practice/live-page/live-page-kind.ts";
import { livePageKinds } from "../packages/live-page/kinds.ts";
import { replaceSource } from "./editor-helper";
import { pageCourseDirectories } from "../tools/content/courses.ts";

interface PageExercise {
  id: string;
  kind: string;
  language: string;
  starterCode: string;
  solution: string;
  tests: { id: string }[];
}

const courses = new URL("../content/courses/", import.meta.url);

function readPageCourses(isWanted: (file: string) => boolean): { file: string; text: string }[] {
  return pageCourseDirectories.flatMap((directory) =>
    readdirSync(new URL(`${directory}/`, courses), { recursive: true })
      .map(String)
      .filter(isWanted)
      .sort()
      .map((file) => ({ file, text: readFileSync(new URL(`${directory}/${file}`, courses), "utf8") })),
  );
}

const exercises = readPageCourses((file) => /-ex-\d+\.json$/.test(file))
  .map(({ text }) => JSON.parse(text) as PageExercise)
  .filter((exercise) => exercise.kind === "WebPage");
const isLive = ({ language, starterCode, solution }: PageExercise) =>
  findLivePageKind(language, starterCode + solution) !== undefined;

/** The checks of the site as one script, so it also runs on a production build. */
function readPageCheck(): string {
  const root = new URL("../", import.meta.url);
  const practice = "apps/web/src/practice/";
  return [
    "packages/live-page/goals.ts",
    "packages/live-page/kinds.ts",
    "packages/live-page/protocol.ts",
    `${practice}web-page/page-sandbox.ts`,
    `${practice}web-page/check.ts`,
    `${practice}live-page/live-page-frame.ts`,
    `${practice}live-page/check-live-page.ts`,
  ]
    .map((file) => stripTypeScriptTypes(readFileSync(new URL(file, root), "utf8")))
    .join("\n")
    .replace(/^import [\s\S]*?from '.*?';$/gm, "")
    .replace(/^const runnerOrigin = .*$/m, 'const runnerOrigin = "http://127.0.0.1:5174";')
    .replace(/^export /gm, "");
}

/** Checks a few exercises at once: each of them waits for its own hidden page. */
function findBrokenExercises(page: Page, list: PageExercise[], check: string): Promise<string[]> {
  return page.evaluate(`(async () => {
    ${readPageCheck()}
    const check = ${check};
    const found = [];
    const queue = ${JSON.stringify(list)};
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const { id, solution, starterCode } = next;
        const solved = await check(next, solution);
        if (solved.status === "timeout") found.push(id + ": no answer");
        for (const goal of solved.tests.filter((item) => !item.passed)) {
          found.push(id + ": the solution misses '" + goal.expected + "': " + goal.actual);
        }
        if ((await check(next, starterCode)).status === "passed") found.push(id + ": the starter code passes");
      }
    }));
    return found;
  })()`);
}

test("every page exercise accepts its solution and rejects its starter code", async ({ page }) => {
  await page.goto("/about");
  const check = "({ id, tests }, source) => checkPage(id, tests, source, JSON.stringify)";
  expect(
    await findBrokenExercises(
      page,
      exercises.filter((exercise) => !isLive(exercise)),
      check,
    ),
  ).toEqual([]);
});

for (const kind of livePageKinds) {
  test(`every live ${kind} exercise accepts its solution and rejects its starter code`, async ({ page }) => {
    await page.goto("/about");
    const check = "({ id, language, tests }, source) => checkLivePage(id, language, tests, source, JSON.stringify)";
    const live = exercises.filter((exercise) => isLive(exercise) && exercise.language === kind);
    expect(await findBrokenExercises(page, live, check)).toEqual([]);
  });

  test(`every live ${kind} example of the lessons draws something`, async ({ page }) => {
    await checkExamples(page, kind);
  });
}

/** Tests of a lesson pass; an example with a failing test on purpose is marked `broken`. */
const exampleGoals: Record<string, object[]> = {
  playwright: [
    { id: "passed", title: "", select: "#tests li[data-status='passed']" },
    { id: "failed", title: "", select: "#tests li[data-status='failed']", count: 0 },
  ],
};

async function checkExamples(page: Page, kind: string) {
  const examples = readPageCourses((file) => file.endsWith("lesson.md")).flatMap(({ file, text }) =>
    [...text.matchAll(/^```(\w+) run([^\n]*)\n([\s\S]*?)^```/gm)]
      .filter(
        ([, language, flags, source]) =>
          language === kind && findLivePageKind(language, source) && !/broken|crash/.test(flags),
      )
      .map(([, kind, , source], index) => ({ id: `${file} #${index + 1}`, kind, source })),
  );
  await page.goto("/about");
  const problems = await page.evaluate(`(async () => {
    ${readPageCheck()}
    const goals = ${JSON.stringify(exampleGoals[kind] ?? [{ id: "drawn", title: "", select: "body > *" }])};
    const queue = ${JSON.stringify(examples)};
    const found = [];
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const { status, tests } = await checkLivePage(next.id, next.kind, goals, next.source, JSON.stringify);
        if (status !== "passed") found.push(next.id + ": " + (tests.find((item) => !item.passed)?.actual ?? status));
      }
    }));
    return found;
  })()`);
  expect(problems).toEqual([]);
}

test("a learner sees the page change and checks it", async ({ page }) => {
  await page.goto("/learn/html-css/html-tags");
  const showAll = page.getByRole("button", { name: "Показать урок целиком" });
  await showAll.click();
  const example = page.locator(".page-example").first();
  const shown = example.frameLocator("iframe");
  await expect(shown.getByRole("heading", { name: "Станция «Горизонт»" })).toBeVisible();
  await example.getByRole("button", { name: "Изменить" }).click();
  await example
    .getByRole("textbox")
    .fill('<h1>Новая вывеска</h1><script>document.body.textContent = "сломано"</script>');
  await expect(shown.getByRole("heading", { name: "Новая вывеска" })).toBeVisible();

  await page.goto("/practice/html-ex-001");
  await page.getByRole("button", { name: "Проверить" }).click();
  const goals = page.locator(".terminal-goals li");
  await expect(goals.first()).toHaveAttribute("data-passed", "false");
  await replaceSource(page, "<h1>Кафе Сэма</h1>\n<p>Какао готово.</p>\n");
  await expect(page.frameLocator(".page-result iframe").getByRole("heading", { name: "Кафе Сэма" })).toBeVisible();
  await page.getByRole("button", { name: "Проверить" }).click();
  await expect(page.locator(".task-passed")).toBeVisible();
});
