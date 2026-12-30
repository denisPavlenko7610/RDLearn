import { expect, test } from "@playwright/test";
import {selectSource} from "./editor-helper";

test("internal links navigate without replacing the document and history restores routes", async ({
  page,
}) => {
  await page.goto("/learn");
  await page.evaluate(() => {
    (window as unknown as { marker: string }).marker = "same-document";
  });
  await page
    .getByRole("searchbox", { name: "Поиск по курсам" })
    .fill("csharp-basic");
  await page.locator('.course-cards a[href="/learn/csharp-basic"]').click();
  await expect(
    page.getByRole("heading", { name: "C#: основы", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => (window as unknown as { marker: string }).marker),
  ).toBe("same-document");
  await page
    .getByRole("link", {
      name: "Вывод в консоль: Console.WriteLine",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Вывод в консоль: Console.WriteLine",
      exact: true,
    }),
  ).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "C#: основы", exact: true }),
  ).toBeVisible();
  await page.goForward();
  await expect(
    page.getByRole("heading", {
      name: "Вывод в консоль: Console.WriteLine",
      exact: true,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => (window as unknown as { marker: string }).marker),
  ).toBe("same-document");
});

test("navigation preserves an edited draft when leaving immediately", async ({
  page,
}) => {
  await page.goto("/practice/cs-ex-001");
  const editor = page.locator(".cm-content");
  await editor.click();
  await selectSource(page);
  await page.keyboard.insertText('Console.WriteLine("SAVED");');
  await page
    .getByRole("link", { name: /К уроку/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/learn\/csharp-basic\/first-output$/);
  await page.goBack();
  await expect(page.locator(".cm-content")).toContainText(
    "SAVED",
  );
});

test("the old page stays until the next one is ready, and the way back leads to the same place", async ({
  page,
}) => {
  await page.goto("/learn/csharp-basic");
  const heading = page.getByRole("heading", {
    name: "C#: основы",
    exact: true,
  });
  await expect(heading).toBeVisible();
  let answer = () => {};
  const ready = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/v1/lessons/csharp-basic/*", async (route) => {
    await ready;
    await route.continue();
  });
  const position = 600;
  await page.evaluate(
    (top) => window.scrollTo({ top, behavior: "instant" }),
    position,
  );
  // A real click would scroll the page to the link first.
  await page
    .locator('.shell-body a[href^="/learn/csharp-basic/"]')
    .first()
    .evaluate((link: HTMLAnchorElement) => link.click());
  await expect(page).toHaveURL(/\/learn\/csharp-basic\/.+/);
  await expect(heading).toBeAttached();
  answer();
  await expect(heading).not.toBeAttached();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.goBack();
  await expect(heading).toBeAttached();
  await expect
    .poll(async () =>
      Math.abs((await page.evaluate(() => window.scrollY)) - position),
    )
    .toBeLessThan(40);
});

test("Unlock opens a level without loading the site again", async ({
  page,
}) => {
  await page.goto("/learn/csharp-advanced");
  const unlock = page.getByRole("link", { name: "Unlock" });
  await expect(unlock).toBeVisible();
  await page.evaluate(() => {
    (window as unknown as { marker: string }).marker = "same-document";
  });
  await unlock.click();
  await expect(unlock).toHaveCount(0);
  await expect(page).toHaveURL(/\?free=1$/);
  expect(
    await page.evaluate(() => (window as unknown as { marker: string }).marker),
  ).toBe("same-document");
});
