import { readdirSync, readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { expect, test } from "@playwright/test";
import { replaceSource } from "./monaco-helper";
import { pageCourseDirectories } from "../tools/content/courses.ts";

interface PageExercise {
  id: string;
  kind: string;
  starterCode: string;
  solution: string;
  tests: { id: string }[];
}

const courses = new URL("../content/courses/", import.meta.url);

function readPageExercises(): PageExercise[] {
  return pageCourseDirectories.flatMap((directory) =>
    readdirSync(new URL(`${directory}/`, courses), { recursive: true })
      .map(String)
      .filter((file) => /-ex-\d+\.json$/.test(file))
      .sort()
      .map((file) => JSON.parse(readFileSync(new URL(`${directory}/${file}`, courses), "utf8")) as PageExercise)
      .filter((exercise) => exercise.kind === "WebPage"),
  );
}

/** The check of the site as one script, so it also runs on a production build. */
function readPageCheck(): string {
  const root = new URL("../", import.meta.url);
  const site = "apps/web/src/practice/web-page/";
  return ["packages/live-page/goals.ts", `${site}page-sandbox.ts`, `${site}check.ts`]
    .map((file) => stripTypeScriptTypes(readFileSync(new URL(file, root), "utf8")))
    .join("\n")
    .replace(/^import [\s\S]*?from '.*?';$/gm, "")
    .replace(/^export /gm, "");
}

test("every page exercise accepts its solution and rejects its starter code", async ({ page }) => {
  await page.goto("/about");
  const problems = await page.evaluate(`(async () => {
    ${readPageCheck()}
    const found = [];
    for (const { id, tests, solution, starterCode } of ${JSON.stringify(readPageExercises())}) {
      const solved = await checkPage(id, tests, solution, JSON.stringify);
      for (const goal of solved.tests.filter((item) => !item.passed)) {
        found.push(id + ": the solution misses '" + goal.expected + "': " + goal.actual);
      }
      const started = await checkPage(id, tests, starterCode, JSON.stringify);
      if (started.status === "passed") found.push(id + ": the starter code passes");
    }
    return found;
  })()`);
  expect(problems).toEqual([]);
});

test("a learner sees the page change and checks it", async ({ page }) => {
  await page.goto("/learn/html-css/html-tags");
  const showAll = page.getByRole("button", { name: "Показать урок целиком" });
  await showAll.click();
  const example = page.locator(".page-example").first();
  const shown = example.frameLocator("iframe");
  await expect(shown.getByRole("heading", { name: "Станция «Горизонт»" })).toBeVisible();
  await example.getByRole("button", { name: "Изменить" }).click();
  await example.getByRole("textbox").fill('<h1>Новая вывеска</h1><script>document.body.textContent = "сломано"</script>');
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
