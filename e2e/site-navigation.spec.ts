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

test("footer opens What's new page with the last ten updates", async ({ page }) => {
  await page.goto("/about");

  await page
    .getByRole("navigation", { name: "Ссылки сайта" })
    .getByRole("link", { name: "Что нового" })
    .click();

  await expect(page).toHaveURL(/\/whats-new$/);
  await expect(page.getByRole("heading", { level: 1, name: "Что нового" })).toBeVisible();
  await expect(page.locator(".whats-new-list > li")).toHaveCount(10);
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

test("catalog distinguishes Alion category counts from all-role technology counts", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/learn");
  for (const [id, scope] of [
    ["frontend-developer", "Категория · Frontend"],
    ["fullstack-javascript", "JavaScript · все роли"],
    ["java-developer", "Java · все роли"],
  ]) {
    const demand = page.locator(`.direction-card:has(a[href="/directions/${id}"]) .direction-demand`);
    await expect(demand.locator(".market-source")).toContainText(`Вакансии в мире на Alion · ${scope}`);
    await expect(demand.locator(".market-source")).toHaveAttribute("href", /^https:\/\/alion\.io\/jobs/);
    await expect(demand.locator(".market-stars svg")).toHaveCount(6);
    const details = demand.locator(".market-frameworks");
    const names = id === "java-developer"
      ? ["Java", "Java Developer", "Java Backend Developer"]
      : ["React.js", "Angular", "Vue.js"];
    const links = details.getByRole("link");
    await expect(links).toHaveCount(names.length);
    for (const name of names) {
      const link = links.filter({ hasText: name + " ·" });
      await expect(link).toContainText(/≈\s*\d/);
      await expect(link).toHaveAttribute("href", /^https:\/\/alion\.io\/jobs/);
    }
    expect(await demand.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
});
