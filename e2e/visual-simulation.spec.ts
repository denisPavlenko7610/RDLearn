import { expect, test } from "@playwright/test";
import { replaceSource } from "./monaco-helper";
import { readSolution } from "./solutions";

test("the robot replays C# output and offers manual steps with reduced motion", async ({ page }) => {
  await page.goto("/practice/cs-ex-044");
  // The runner loads only after the editor gets focus.
  await page.getByRole("textbox", { name: "Редактор кода C#" }).focus();
  await expect(page.locator(".runtime-status.online")).toBeVisible();
  await replaceSource(page, 'for (int step = 0; step < 5; step++) Console.WriteLine("RIGHT"); Console.WriteLine("TAKE");');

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
  // Wait for the new result first: the short timeout is for the replay, not for running C#.
  await expect(replay).not.toContainText("столбец 2");
  await expect(replay).toContainText("Детали: 1 из 1.", { timeout: 1000 });
  await expect(replay.getByRole("button", { name: "Шаг" })).toBeDisabled();
});


test("Delta checks each station map and replays the first failed route", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/practice/cs-ex-046");
  // The runner loads only after the editor gets focus.
  await page.getByRole("textbox", { name: "Редактор кода C#" }).focus();
  await expect(page.locator(".runtime-status.online")).toBeVisible();

  const exercise = await page.request.get("/api/v1/exercises/cs-ex-046").then(response => response.json());
  const replaceCode = (source: string) => replaceSource(page, source);

  const check = page.getByRole("button", { name: /Проверить/ });
  const replay = page.getByRole("region", { name: "Карта робота" });
  const mapLine = exercise.starterCode.split("\n")[0];
  await replaceCode(`// ${mapLine}\nfor (int i = 0; i < 5; i++) Console.WriteLine("RIGHT");\nConsole.WriteLine("TAKE");`);
  await check.click();
  await expect(replay).toContainText("Команда 3. Робот упёрся");
  await expect(replay).toContainText("Строка 1, столбец 3");
  await expect(page.locator(".exercise-card")).toContainText("1/3");

  await replaceCode(readSolution("cs-ex-046"));
  await check.click();
  await expect(page.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
  await expect(page.locator(".exercise-card")).toContainText("3/3");
  await expect(replay).toContainText("Все детали собраны.");
});
