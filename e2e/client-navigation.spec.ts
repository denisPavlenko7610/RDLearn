import { expect, test } from "@playwright/test";

test("internal links navigate without replacing the document and history restores routes", async ({
  page,
}) => {
  await page.goto("/learn");
  await page.evaluate(() => {
    (window as unknown as { marker: string }).marker = "same-document";
  });
  await page.getByText("Отдельные курсы", { exact: true }).click();
  await page.getByRole("searchbox", { name: "Поиск по курсам" }).fill("csharp-basic");
  await page.locator('.practice-tasks a[href="/learn/csharp-basic"]').click();
  await expect(
    page.getByRole("heading", { name: "C#: основы", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => (window as unknown as { marker: string }).marker),
  ).toBe("same-document");
  await page.getByRole("link", { name: "Вывод в консоль: Console.WriteLine", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Вывод в консоль: Console.WriteLine", exact: true }),
  ).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "C#: основы", exact: true }),
  ).toBeVisible();
  await page.goForward();
  await expect(
    page.getByRole("heading", { name: "Вывод в консоль: Console.WriteLine", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => (window as unknown as { marker: string }).marker),
  ).toBe("same-document");
});

test("navigation preserves an edited draft when leaving immediately", async ({
  page,
}) => {
  await page.goto("/practice/cs-ex-001");
  const editor = page.locator(".monaco-editor .view-lines");
  await editor.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.insertText('Console.WriteLine("SAVED");');
  await page
    .getByRole("link", { name: /К уроку/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/learn\/csharp-basic\/first-output$/);
  await page.goBack();
  await expect(page.locator(".monaco-editor .view-lines")).toContainText(
    "SAVED",
  );
});
