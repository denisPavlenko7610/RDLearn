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
      body: JSON.stringify({
        months: [{ month: "2026-12", once: 4, few: 3, many: 2, returned: 1 }],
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
            web: { files: 1060, bytes: 10_000_000 },
            runner: { files: 88, bytes: 20_000_000 },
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
  await expect(statistics.getByText(/Посетителей за .*— 9\./)).toBeVisible();
  await expect(
    statistics.getByRole("heading", { name: "Лимиты" }),
  ).toBeVisible();
  await expect(statistics).toContainText(/Сайт: 1\s*060 из 20\s*000 файлов/);
  await expect(statistics).toContainText(/Runner: 88 из 20\s*000 файлов/);
  await expect(statistics).not.toContainText(/Cloudflare Pages/i);
});
