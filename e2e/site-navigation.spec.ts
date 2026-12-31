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