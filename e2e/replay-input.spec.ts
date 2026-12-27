import { expect, test } from "@playwright/test";

test("the frequency game replays previous guesses and resets for another round", async ({ page }) => {
  await page.goto("/practice/cs-ex-045");
  const editor = page.locator(".monaco-editor .view-lines");
  await expect(editor).toBeVisible();
  page.on("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Ещё" }).click();
  await page.getByRole("button", { name: "Вернуть начальный код" }).click();
  await expect(editor).toContainText("Сравни догадку");
  await editor.click();
  await expect(page.locator(".runtime-status.online")).toBeVisible();

  const answer = page.getByLabel("Новая догадка");
  const send = page.getByRole("button", { name: "Отправить догадку" });
  const check = page.getByRole("button", { name: "Проверить" });
  const output = page.locator("#practice-output .stdout");
  const resultState = page.locator("#practice-output .result-state");

  for (const guess of ["0", "11"]) {
    await answer.fill(guess);
    await send.click();
    await expect(resultState).toHaveText("ВЫПОЛНЯЕТСЯ");
    await expect.poll(() => resultState.textContent(), { timeout: 45_000 }).not.toBe("ВЫПОЛНЯЕТСЯ");
    expect(await resultState.textContent(), await page.locator("#practice-output").innerText()).toBe("УСПЕХ");
  }

  await expect(page.getByText("Ответы по порядку: 0, 11")).toBeVisible();
  await expect(output).toContainText("Получена догадка: 0.\nПолучена догадка: 11.");
  await expect(check).toBeDisabled();

  await page.getByRole("button", { name: "Начать заново" }).click();
  await expect(answer).toHaveValue("");
  await expect(check).toBeEnabled();
  await check.click();
  await expect(resultState).toHaveText("ЕСТЬ РАСХОЖДЕНИЯ");
});