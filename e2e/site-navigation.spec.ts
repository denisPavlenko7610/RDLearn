import { expect, test } from "@playwright/test";

test("author projects are linked from the desktop sidebar and footer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/licenses");

  const sidebar = page.getByRole("navigation", { name: "Основная навигация" });
  const projectsLink = sidebar.getByRole("link", { name: "Проекты автора" });
  await expect(projectsLink).toHaveAttribute("href", "/projects");
  await expect(projectsLink).toBeInViewport();
  await projectsLink.click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(projectsLink).toHaveAttribute("aria-current", "page");

  await expect(
    page
      .getByRole("navigation", { name: "Ссылки сайта" })
      .getByRole("link", { name: "Проекты автора" }),
  ).toHaveAttribute("href", "/projects");
});

test("mobile bottom navigation shows icons and keeps accessible labels", async ({ page }) => {
  await page.goto("/about");

  const navigation = page.getByRole("navigation", { name: "Основная навигация" });
  for (const width of [360, 412]) {
    await page.setViewportSize({ width, height: 915 });
    for (const label of ["Главная", "Мой курс", "Все курсы", "Песочница", "Прогресс"]) {
      const link = navigation.getByRole("link", { name: label });
      await expect(link).toBeVisible();
      await expect(link.locator("span")).toHaveCSS("clip-path", "inset(50%)");
    }
  }
});

test("market demand lists JavaScript searches separately", async ({ page }) => {
  await page.goto("/about#job-demand");
  await page.getByText("Данные по направлениям").click();

  for (const technology of ["React", "Vue", "Angular", "Next.js", "Node.js", "NestJS"]) {
    await expect(page.getByText(`Текст · ${technology} Developer`)).toBeVisible();
  }
  await expect(page.getByText("Fullstack C#/.NET-разработчик")).toBeVisible();
});