import { expect, test } from "@playwright/test";

test("companion reactions move only while motion is allowed and the tab is visible", async ({
  page,
}) => {
  await page.goto("/practice/cs-ex-001");

  const companion = page.locator(".companion");
  const portrait = companion.locator(".companion-art .character-art");
  await expect(companion).toBeVisible();
  await expect(companion).toHaveAttribute("data-motion", "on");

  const setReaction = (mood: string, reaction?: string) =>
    page.locator(".companion-art").evaluate(
      (element, nextMood) => {
        const art = element as HTMLElement;
        art.dataset.mood = nextMood.mood;
        if (nextMood.reaction) art.dataset.reaction = nextMood.reaction;
        else delete art.dataset.reaction;
      },
      { mood, reaction },
    );
  const animationName = () =>
    portrait.evaluate((element) => getComputedStyle(element).animationName);

  await setReaction("neutral");
  await expect.poll(animationName).toBe("none");

  const editor = page.locator(".monaco-editor .view-lines");
  await expect(editor).toBeVisible({ timeout: 360_000 });
  await setReaction("proud", "passed");
  await expect.poll(animationName).toBe("companion-success");

  const isMac = await page.evaluate(() =>
    navigator.userAgent.includes("Macintosh"),
  );
  await editor.click();
  await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
  await page.keyboard.insertText(
    'Console.WriteLine("Typing while the portrait reacts");',
  );
  await expect(editor).toContainText("Typing while the portrait reacts");

  await setReaction("thinking", "failed");
  await expect.poll(animationName).toBe("companion-thinking");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(companion).toHaveAttribute("data-motion", "off");
  await expect.poll(animationName).toBe("none");

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(companion).toHaveAttribute("data-motion", "on");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(companion).toHaveAttribute("data-motion", "off");
  await expect.poll(animationName).toBe("none");
});
