import { expect, test } from "@playwright/test";

test("an algorithm plays step by step and accepts the learner's own numbers", async ({ page }) => {
  await page.goto("/learn/algorithms/logarithms");
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  const player = page.getByRole("region", { name: /^Посмотри по шагам/ }).first();
  const position = player.getByRole("slider", { name: "Номер шага" });
  const note = player.locator(".visual-note");

  const start = await note.innerText();
  await player.getByRole("button", { name: "Шаг вперёд" }).press("Enter");
  await expect(position).toHaveAttribute("aria-valuetext", /^Шаг 2 из/);
  await expect(note).not.toHaveText(start);
  await player.getByRole("button", { name: "Шаг назад" }).press("Enter");
  await expect(note).toHaveText(start);

  await player.getByRole("button", { name: "Свои данные" }).click();
  await player.getByRole("textbox").first().fill("4, x");
  await player.getByRole("button", { name: "Показать", exact: true }).click();
  await expect(player.getByRole("alert")).toContainText("целые числа");
  await player.getByRole("textbox").first().fill("4 8 9");
  await player.getByRole("button", { name: "Показать", exact: true }).click();
  await expect(player.getByRole("alert")).toBeEmpty();
  await expect(player.locator(".visual-scene")).toContainText("9");
  await expect(player.locator(".visual-scene")).not.toContainText("120");
});

test("a class diagram shows the calls and fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/learn/csharp-patterns/decorator");
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  const diagram = page.getByRole("figure").filter({ hasText: "Схема" }).first();
  await diagram.getByRole("button", { name: "Шаг вперёд" }).click();
  await expect(diagram.locator('.diagram-box[data-state="active"]')).not.toHaveCount(0);
  await expect(diagram.locator(".visual-note")).not.toBeEmpty();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("commands of a lesson show their answers and the branches", async ({ page }) => {
  await page.goto("/learn/git/git-branches");
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  const player = page.getByRole("region", { name: "Команды по шагам" }).first();
  const next = player.getByRole("button", { name: "Шаг вперёд" });
  const repository = player.getByRole("region", { name: "Репозиторий" });
  await next.press("Enter");
  await expect(player.getByRole("group", { name: "Команды и ответы" })).toContainText("Switched to a new branch");
  await next.press("Enter");
  await expect(repository).toContainText("Изменены в папке");
  await next.press("Enter");
  await expect(repository.getByRole("listitem")).toHaveCount(3);
});

test("requests of a lesson show which computer answered", async ({ page }) => {
  await page.goto("/learn/network-basics/dns");
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  const player = page.getByRole("region", { name: "Команды по шагам" }).first();
  const next = player.getByRole("button", { name: "Шаг вперёд" });
  const cafe = player.getByRole("list", { name: "Компьютеры сети" }).getByRole("listitem").first();
  await next.press("Enter");
  await next.press("Enter");
  await expect(cafe).toContainText("GET /menu");
  await expect(cafe).toContainText("200");
});

test("a merge conflict is solved in the editor of the terminal", async ({ page }) => {
  await page.goto("/practice/git-ex-013");
  const command = page.getByLabel("Команда", { exact: false }).and(page.getByRole("textbox"));
  const run = async (line: string) => {
    await command.fill(line);
    await command.press("Enter");
  };
  await run("git merge mira");
  await expect(page.getByRole("log")).toContainText("CONFLICT (content)");
  await run("nano price.txt");
  const text = page.getByRole("textbox", { name: "Текст файла" });
  await expect(text).toHaveValue(/<<<<<<< HEAD/);
  await text.fill("чай 60\nкофе 100");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await run("git add price.txt");
  await run('git commit -m "Договориться"');
  await expect(page.getByRole("region", { name: "Репозиторий" })).toContainText("Договориться");
  await page.getByRole("button", { name: "Проверить" }).click();
  await expect(page.getByText("Всё сделано. Задание завершено!")).toBeVisible();
});

test("a picture of game math counts again while a point moves", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/learn/game-math/math-distance");
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  const plane = page.getByRole("region", { name: /расстояние между точками/ });
  const distance = plane.locator(".plane-facts > div").filter({ hasText: "расстояние" }).locator(".plane-value");
  await expect(distance).toHaveText("5");

  const point = plane.getByRole("button", { name: /^Точка B/ });
  await point.press("ArrowRight");
  await expect(distance).toHaveText("5.41");
  await plane.getByRole("button", { name: "Как в уроке" }).click();
  await expect(distance).toHaveText("5");

  await plane.scrollIntoViewIfNeeded();
  const from = (await point.locator("circle").last().boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x - 60, from.y + 20, { steps: 4 });
  await page.mouse.up();
  await expect(distance).not.toHaveText("5");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("a compose file is taken apart line by line and its containers come up one command at a time", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/learn/docker/docker-compose");
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  const walk = page.getByRole("region", { name: /^Разбери по строкам/ });
  await walk.getByRole("button", { name: "guests:", exact: true }).click();
  await expect(walk.locator(".visual-note")).toContainText("Тома, которые завёл себе проект");

  const terminal = page.getByRole("region", { name: "Команды по шагам" }).first();
  await terminal.getByRole("button", { name: "Шаг вперёд" }).click();
  await expect(terminal).toContainText("Сеть station_default");
  await expect(terminal).toContainText("localhost:8080 → 80");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("an image is built and answers in the pretend Docker", async ({ page }) => {
  await page.goto("/practice/dk-ex-009");
  const command = page.getByLabel("Команда", { exact: false }).and(page.getByRole("textbox"));
  for (const line of [
    `echo 'CMD ["node", "server.js"]' >> Dockerfile`,
    "docker build -t menu .",
    "docker run -d --name menu -p 8080:3000 menu",
    "curl http://localhost:8080",
  ]) {
    await command.fill(line);
    await command.press("Enter");
  }
  await expect(page.getByRole("log")).toContainText("Суп дня: тыквенный");
  await page.getByRole("button", { name: "Проверить" }).click();
  await expect(page.getByText("Всё сделано. Задание завершено!")).toBeVisible();
});

test("a spring swings, settles with more damping and fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/learn/game-physics/spring-and-damping");
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  const spring = page.getByRole("region", { name: "Запусти: груз на пружине" });
  const swing = spring.locator(".plane-value").first();
  await expect(swing).toHaveText("3");
  await expect(spring).toContainText("сейчас качается");
  await spring.getByRole("button", { name: "Пуск" }).click();
  await expect(swing).not.toHaveText("3");
  await spring.getByRole("slider", { name: /затухание/ }).fill("16");
  await expect(spring).not.toContainText("сейчас качается");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
