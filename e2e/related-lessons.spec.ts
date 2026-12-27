import { expect, test } from "@playwright/test";

test("recommendations open the original lessons in their courses", async ({
  page,
}) => {
  const cases = [
    [
      "/learn/csharp-intermediate/int-lesson-001",
      "Типы данных",
      /\/learn\/csharp-basic\//,
    ],
    [
      "/learn/python-basics/py-lesson-004",
      "Переменные и типы",
      /\/learn\/python-basics\//,
    ],
    [
      "/learn/ai-agents/ai-lesson-001",
      "Сравнения и bool",
      /\/learn\/python-basics\//,
    ],
    [
      "/learn/ai-agents/ai-lesson-002",
      "Переменные и типы",
      /\/learn\/python-basics\//,
    ],
  ] as const;
  for (const [consumer, title, sourceCourse] of cases) {
    await page.goto(consumer);
    await page
      .getByRole("region", { name: "Связанные уроки" })
      .getByRole("link", { name: title })
      .click();
    await expect(page).toHaveURL(sourceCourse);
    await expect(
      page.getByRole("heading", { name: title, exact: true }).first(),
    ).toBeVisible();
  }
});
