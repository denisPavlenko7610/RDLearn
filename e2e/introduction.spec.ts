import { expect, test } from "@playwright/test";
import { openHomeAfterIntroduction } from "./introduction";

test("a newcomer starts with the introduction and may mark it as known", async ({ page }) => {
  await page.goto("/start");
  const next = page.getByRole("button", { name: "Дальше", exact: true });
  await next.click();
  await page.getByLabel("Начинаю с нуля").check();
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
  await page.goto("/learn");
  await expect(page.getByRole("region", { name: "Введение в программирование" })).toContainText("Зачтено без проверки");
});

test("the introduction is not offered to those who know another language", async ({ page }) => {
  await page.goto("/start");
  const next = page.getByRole("button", { name: "Дальше", exact: true });
  await next.click();
  await page.getByLabel("Знаю другой язык").check();
  await page.getByRole("button", { name: "Пропустить" }).click();
  await expect(page).toHaveURL(/\/learn\/csharp-basic\//);
  await page.goto("/learn");
  const card = page.getByRole("region", { name: "Введение в программирование" });
  await expect(card).toContainText("Можно пропустить");
  await expect(page.getByRole("article").getByText("Введение в программирование")).toHaveCount(0);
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
