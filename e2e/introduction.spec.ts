import { expect, test } from "@playwright/test";
import { openHomeAfterIntroduction } from "./introduction";

test("a newcomer starts with the introduction and may mark it as known", async ({ page }) => {
  await page.goto("/start");
  const next = page.getByRole("button", { name: "Дальше", exact: true });
  await next.click();
  await page.getByRole("radio", { name: /Пока никакой/ }).check();
  await next.click();
  await next.click();
  await page.getByRole("button", { name: "Начать с введения" }).click();
  await expect(page).toHaveURL(/\/learn\/programming-intro\/intro-lesson-001$/);

  // The first lesson of a subject offers the introduction; the next one does not.
  const offer = page.getByRole("region", { name: "Программирование с нуля?" });
  await page.goto("/learn/csharp-basic/first-output");
  await expect(offer.getByRole("link", { name: "Пройти введение" })).toHaveAttribute(
    "href",
    "/learn/programming-intro/intro-lesson-001",
  );
  await page.goto("/learn/csharp-basic/cs-lesson-002");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(offer).toHaveCount(0);

  await page.goto("/learn/python-basics/py-lesson-001");
  await offer.getByRole("button", { name: "Уже знаю основы" }).click();
  await expect(offer).toHaveCount(0);

  // The answer is saved, so no other subject asks again.
  const courses = page.waitForResponse((response) => response.url().endsWith("/api/v1/courses"));
  await page.goto("/learn/csharp-basic/first-output");
  await courses;
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(offer).toHaveCount(0);
});

test("the introduction is not offered to those who know another language", async ({ page }) => {
  await page.goto("/start");
  const next = page.getByRole("button", { name: "Дальше", exact: true });
  await next.click();
  await page.getByRole("radio", { name: "Python" }).check();
  await page.getByRole("button", { name: "Пропустить" }).click();
  await expect(page).toHaveURL(/\/learn\/csharp-basic\//);
  const courses = page.waitForResponse((response) => response.url().endsWith("/api/v1/courses"));
  await page.goto("/learn/csharp-basic/first-output");
  await courses;
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(page.getByRole("region", { name: "Программирование с нуля?" })).toHaveCount(0);
});

test("cropped characters stand on the block below them", async ({ page }) => {
  const gap = (upper: string, lower: string) =>
    page.evaluate(([upper, lower]) => {
      const box = document.querySelector(upper)!.getBoundingClientRect();
      const rounded = Math.round(document.querySelector(lower)!.getBoundingClientRect().top - box.bottom);
      return rounded === 0 ? 0 : rounded;
    }, [upper, lower]);
  for (const height of [720, 880, 1080]) {
    await page.setViewportSize({ width: 1280, height });
    await page.goto("/learn/csharp-basic/first-output");
    await expect(page.locator(".companion .character-art")).toBeVisible();
    expect(await gap(".companion .character-art", ".companion-bubble"), `${height}px`).toBe(0);
  }
  await page.goto("/start");
  await expect(page.locator(".start-card .character-art")).toBeVisible();
  await expect.poll(() => gap(".start-card .character-art", ".start-card .character-art + p")).toBe(0);
  await openHomeAfterIntroduction(page);
  await expect(page.locator(".home-hero .character-art")).toBeVisible();
  await page.setViewportSize({ width: 1000, height: 880 });
  await page.goto("/learn");
  await expect(page.locator(".page-header .character-art")).toBeVisible();
});

test("lessons compare the code with the known language, which can be changed in the settings", async ({ page }) => {
  const lesson = "/learn/csharp-basic/cs-lesson-002";
  const comparison = page.getByRole("complementary", { name: /^Сравни:/ });
  await page.goto("/start");
  const next = page.getByRole("button", { name: "Дальше", exact: true });
  await next.click();
  await page.getByRole("radio", { name: "Python" }).check();
  await page.screenshot({ path: test.info().outputPath("picker.png"), fullPage: true });
  await page.getByRole("button", { name: "Пропустить" }).click();
  await expect(page).toHaveURL(/\/learn\/csharp-basic\//);

  await page.goto(lesson);
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  await expect(comparison).toHaveCount(1);
  await expect(comparison).toContainText("charge -= 20");
  await comparison.scrollIntoViewIfNeeded();
  await comparison.screenshot({ path: test.info().outputPath("compare.png") });
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await comparison.getByRole("link", { name: "Сменить язык" }).click();
  await expect(page.getByRole("radio", { name: "Python" })).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.screenshot({ path: test.info().outputPath("settings-mobile.png") });
  await page.setViewportSize({ width: 1280, height: 880 });

  // The language of the course itself needs no comparison, and neither does a newcomer.
  for (const [option, count] of [["Go", 1], ["C#", 0], [/Пока никакой/, 0]] as const) {
    await page.goto("/settings");
    const radio = page.getByRole("radio", { name: option, exact: true });
    await radio.check();
    // Wait for the IndexedDB write before reloading; WebKit may cancel a pending transaction on navigation.
    await expect
      .poll(() =>
        page.evaluate(async () => {
          const database = await new Promise<IDBDatabase>((resolve, reject) => {
            const opening = indexedDB.open("rdlearn-progress");
            opening.onsuccess = () => resolve(opening.result);
            opening.onerror = () => reject(opening.error);
          });
          const language = await new Promise<string | undefined>((resolve, reject) => {
            const reading = database.transaction("settings", "readonly").objectStore("settings").get("start");
            reading.onsuccess = () => resolve(reading.result?.value?.language);
            reading.onerror = () => reject(reading.error);
          });
          database.close();
          return language;
        }),
      )
      .toBe(await radio.getAttribute("value"));
    await page.reload();
    await expect(radio).toBeChecked();
    await page.goto(lesson);
    await expect(page.getByRole("heading", { name: "Переменные", level: 1 })).toBeAttached();
    await expect(page.getByRole("heading", { name: "Знак = не значит «равно»" })).toBeAttached();
    await expect(comparison).toHaveCount(count);
  }
});

test("known frameworks are asked once after the sign-in and choose the comparison", async ({ page }) => {
  await openHomeAfterIntroduction(page);
  // The rest of the page only needs a signed-in account whose progress has been synced.
  await page.route(/googleapis\.com|gstatic\.com/, (route) => route.abort());
  await page.evaluate(() =>
    localStorage.setItem(
      "rdlearn.cloud-account",
      JSON.stringify({ uid: "e2e", name: "Тест", savedAt: Date.now(), dirty: false }),
    ),
  );
  await page.goto("/learn");
  const offer = page.getByRole("dialog", { name: "Что уже знакомо?" });
  await expect(offer).toBeVisible();
  const save = offer.getByRole("button", { name: "Сохранить" });
  await expect(save).toBeDisabled();
  await expect(offer.getByRole("checkbox", { name: "Unity" })).toHaveCount(0);
  await offer.getByRole("radio", { name: "C#" }).check();
  await offer.getByRole("checkbox", { name: "Unity" }).check();
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await offer.evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth)).toBe(true);
  await save.click();
  await expect(offer).toHaveCount(0);

  await page.goto("/settings");
  await expect(page.getByRole("checkbox", { name: "Unity" })).toBeChecked();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
