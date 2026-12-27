import { expect, test } from "@playwright/test";

for (const [course, lesson, exercise, guide] of [
  ["python-basics", "py-lesson-001", "py-ex-001", "vera"],
  ["ai-agents", "ai-lesson-001", "ai-ex-001", "mark"],
]) {
  test(`only the assigned companion appears throughout ${course}`, async ({ page }) => {
    await page.goto("/learn/" + course);
    await expect(page.locator(".page-header .character-" + guide)).toBeVisible();

    await page.goto(`/learn/${course}/${lesson}`);
    const companion = page.locator(".companion");
    await expect(companion).toHaveAttribute("data-speaker", guide);
    const next = page.getByRole("button", { name: "Дальше", exact: true });
    await expect(next).toBeVisible();
    while (await next.isVisible()) {
      await next.click();
      await expect(companion).toHaveAttribute("data-speaker", guide);
    }

    await page.goto("/practice/" + exercise);
    await expect(companion).toHaveAttribute("data-speaker", guide);
    await expect(companion.locator(".character-" + guide)).toBeVisible();
    const response = await page.request.get("/api/v1/exercises/" + exercise);
    expect((await response.json()).lesson.after.speaker).toBe(guide);
  });
}
