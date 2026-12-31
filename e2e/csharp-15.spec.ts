import { expect, test } from "@playwright/test";
import { openHomeAfterIntroduction } from "./introduction";
import { replaceSource } from "./editor-helper";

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

test("the playground runs labeled jumps, collection arguments and extension indexers", async ({ page }) => {
  await openHomeAfterIntroduction(page);
  await page.goto("/playground");
  await replaceSource(
    page,
    `using System;
using System.Collections.Generic;

HashSet<string> codes = [with(StringComparer.OrdinalIgnoreCase), "A7", "a7"];
Board board = new(["skip", "ready", "stop"]);
rows: for (int row = 0; row < 3; row++)
{
    for (int column = 0; column < 2; column++)
    {
        if (row == 0 && column == 0) continue rows;
        Console.WriteLine(board[row] + codes.Count);
        break rows;
    }
}

closed record class Display;
sealed record class Board(string[] Labels) : Display;
static class Access
{
    extension(Board board)
    {
        public string this[int row] => board.Labels[row];
    }
}`,
  );
  await page.getByRole("button", { name: /Запустить/ }).click({ timeout: 360_000 });
  await expect(page.locator(".stdout")).toHaveText("ready1", { timeout: 360_000 });
});
