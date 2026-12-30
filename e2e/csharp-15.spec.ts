import { expect, test } from "@playwright/test";
import { openHomeAfterIntroduction } from "./introduction";
import { replaceSource } from "./monaco-helper";

test("the playground compiles C# 15 unions", async ({ page }) => {
  await openHomeAfterIntroduction(page);
  await page.goto("/playground");
  await replaceSource(
    page,
    `Signal signal = new Lost(7);
System.Console.WriteLine(signal switch { Clear => "чисто", Lost lost => $"канал {lost.Channel}" });
record Clear;
record Lost(int Channel);
union Signal(Clear, Lost);`,
  );
  await page.getByRole("button", { name: /Запустить/ }).click({ timeout: 360_000 });
  await expect(page.locator(".stdout")).toHaveText("канал 7", { timeout: 360_000 });
});
