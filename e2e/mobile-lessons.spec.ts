import { expect, test } from "@playwright/test";

test("C# lessons stay usable with mobile touch input at 360 and 390 px", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Touch emulation is verified in Chromium.");

  for (const width of [360, 390]) {
    const context = await browser.newContext({
      baseURL: "http://127.0.0.1:5173",
      viewport: { width, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();

    try {
      // The narrow screen is the strict one; the wide one only needs a sample.
      for (let number = 1; number <= 20; number += width === 360 ? 1 : 5) {
        const id = `cs-lesson-${String(number).padStart(3, "0")}`;
        await page.goto(`/learn/csharp-basic/${id}`);
        await expect(page.locator(".lesson-article h1")).toBeVisible();

        const dimensions = await page.evaluate(() => ({
          viewport: window.innerWidth,
          document: document.documentElement.scrollWidth,
          body: document.body.scrollWidth,
          touchPoints: navigator.maxTouchPoints,
        }));
        expect(dimensions.viewport).toBe(width);
        expect(dimensions.touchPoints).toBeGreaterThan(0);
        expect(dimensions.document).toBeLessThanOrEqual(width);
        expect(dimensions.body).toBeLessThanOrEqual(width);
      }

      await page.goto("/learn/csharp-basic/cs-lesson-001");
      await expect(page.locator(".lesson-article h1")).toHaveText("Вывод в консоль: Console.WriteLine");
      const showWhole = page.getByRole("button", { name: "Показать урок целиком" });
      if (await showWhole.isVisible()) await showWhole.tap();
      await expect(page.getByRole("button", { name: "Показывать по шагам" })).toBeVisible();

      const example = page.locator(".lesson-example").first();
      await expect(example).toBeVisible();
      await example.getByRole("button", { name: "Изменить" }).tap();
      const editor = example.getByRole("textbox", { name: "Код примера" });
      await expect(editor).toBeVisible();
      await editor.tap();
      await editor.fill('Console.WriteLine("MOBILE");');
      await expect(editor).toHaveValue('Console.WriteLine("MOBILE");');
      await example.getByRole("button", { name: "Вернуть как было" }).tap();
      await expect(example.locator("pre")).toHaveText('Console.WriteLine("Hello, Horizon!");');

      const quiz = page.locator(".lesson-quiz").first();
      await expect(quiz).toBeVisible();
      const answer = quiz.locator(".lesson-quiz-options button").first();
      await answer.tap();
      await expect(answer).toHaveAttribute("aria-pressed", "true");

      await page.goto("/learn/csharp-basic/cs-lesson-020");
      await expect(page.locator(".lesson-article h1")).toHaveText("Итоговый проект: консольное приложение");
      const longCode = page.locator(".lesson-article pre").filter({ hasText: 'stock["bolt"]' });
      await expect(longCode).toBeVisible();
      const codeDimensions = await longCode.evaluate((element) => ({
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth,
      }));
      expect(codeDimensions.scrollWidth).toBeGreaterThan(codeDimensions.clientWidth);

      const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(pageWidth).toBeLessThanOrEqual(width);
    } finally {
      await context.close();
    }
  }
});