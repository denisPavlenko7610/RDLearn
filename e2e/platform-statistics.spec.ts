import { expect, test } from "@playwright/test";

test("monthly visitors and hosting limits appear at the bottom of progress statistics", async ({
  page,
}) => {
  test.skip(
    process.env.VITE_VISIT_COUNTER !== "on",
    "Run with playwright.statistics.config.ts to enable the static visit counter.",
  );

  await page.route("**/api/v1/visits", (route) =>
    route.fulfill({
      contentType: "application/json",
      headers: { "X-Statistics-Stale": "true" },
      body: JSON.stringify({
        months: [{ month: "2026-12", once: 4, few: 3, many: 2, returned: 1 }],
        asOf: Date.parse("2027-01-01T10:00:00Z"),
      }),
    }),
  );
  await page.route("**/release.json", (route) =>
    route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        pagesUsage: {
          fileLimit: 20000,
          projects: {
            web: { files: 1060, courseFiles: 320, bytes: 10_000_000 },
            runner: { files: 88, courseFiles: 0, bytes: 20_000_000 },
          },
        },
      }),
    }),
  );

  await page.goto("/progress");

  const statistics = page.getByRole("region", { name: "Статистика сайта" });
  await expect(
    page.locator(".progress-page-note + .progress-platform-statistics"),
  ).toBeVisible();
  await expect(statistics).not.toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  await expect(statistics.getByText(/Посетителей за .*— 9\./)).toBeVisible();
  await expect(statistics).toContainText(
    "Источник статистики временно недоступен",
  );
  await expect(statistics).toContainText("2027");
  await expect(
    statistics.getByRole("heading", { name: "Лимиты" }),
  ).toBeVisible();
  await expect(statistics).toContainText(/Сайт: 1\s*060 из 20\s*000 файлов/);
  await expect(statistics).toContainText(/Runner: 88 из 20\s*000 файлов/);
  await expect(statistics).toContainText(
    /Сайт: прогноз при удвоении числа курсов.*1\s*380.*18\s*620/,
  );
  await expect(statistics).toContainText(
    /Runner: прогноз при удвоении числа курсов.*88.*19\s*912/,
  );
  await expect(statistics).not.toContainText(/Cloudflare Pages/i);
});

test("cached Firebase statistics show their source date when Google is unavailable", async ({
  page,
}) => {
  test.skip(
    process.env.VITE_VISIT_COUNTER !== "on",
    "Run with playwright.statistics.config.ts to enable the static visit counter.",
  );

  await page.route("**/api/v1/cloud-usage", (route) =>
    route.fulfill({
      contentType: "application/json",
      headers: { "X-Statistics-Stale": "true" },
      body: JSON.stringify({
        reads: 120,
        writes: 30,
        deletes: 0,
        bytes: 2048,
        asOf: Date.parse("2027-01-01T10:00:00Z"),
      }),
    }),
  );

  await page.goto("/support");
  const statistics = page.locator(".info-cloud-usage");
  await expect(statistics).toContainText("Источник временно недоступен");
  await expect(statistics).toContainText("2027");
  await expect(statistics).toContainText(/Чтений сегодня: 120/);
});
