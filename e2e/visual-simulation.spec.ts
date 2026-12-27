import { expect, test } from "@playwright/test";

test("the robot replays C# output and offers manual steps with reduced motion", async ({ page }) => {
  await page.goto("/practice/cs-ex-044");
  await page.locator(".monaco-editor .view-lines").click();
  await expect(page.locator(".runtime-status.online")).toBeVisible();
  const shortcut = await page.evaluate(() => navigator.userAgent.includes("Macintosh") ? "Meta+A" : "Control+A");
  await page.keyboard.press(shortcut);
  await page.keyboard.insertText('for (int step = 0; step < 5; step++) Console.WriteLine("RIGHT"); Console.WriteLine("TAKE");');

  const check = page.getByRole("button", { name: /Проверить/ });
  const replay = page.getByRole("region", { name: "Карта робота" });
  await check.click();
  await expect(replay).toContainText("Все детали собраны.");
  await expect(page.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
  await replay.getByRole("button", { name: "Сначала" }).click();
  await expect(replay).toContainText("столбец 1");
  await replay.getByRole("button", { name: "Шаг" }).click();
  await expect(replay).toContainText("столбец 2");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await check.click();
  await expect(replay).toContainText("Детали: 1 из 1.", { timeout: 1000 });
  await expect(replay.getByRole("button", { name: "Шаг" })).toBeDisabled();
});


test("Delta checks each station map and replays the first failed route", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/practice/cs-ex-046");
  const editor = page.locator(".monaco-editor .view-lines");
  await editor.click();
  await expect(page.locator(".runtime-status.online")).toBeVisible();

  const exercise = await page.request.get("/api/v1/exercises/cs-ex-046").then(response => response.json());
  const replaceCode = async (source: string) => {
    await editor.click();
    const selectAll = await page.evaluate(() => navigator.userAgent.includes("Macintosh") ? "Meta+A" : "Control+A");
    await page.keyboard.press(selectAll);
    await page.keyboard.insertText(source);
  };

  const check = page.getByRole("button", { name: /Проверить/ });
  const replay = page.getByRole("region", { name: "Карта робота" });
  const mapLine = exercise.starterCode.split("\n")[0];
  await replaceCode(`// ${mapLine}\nfor (int i = 0; i < 5; i++) Console.WriteLine("RIGHT");\nConsole.WriteLine("TAKE");`);
  await check.click();
  await expect(replay).toContainText("Команда 3. Робот упёрся");
  await expect(replay).toContainText("Строка 1, столбец 3");
  await expect(page.locator(".exercise-card")).toContainText("1/3");

  await replaceCode(exercise.solution);
  await check.click();
  await expect(page.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
  await expect(page.locator(".exercise-card")).toContainText("3/3");
  await expect(replay).toContainText("Все детали собраны.");
});
