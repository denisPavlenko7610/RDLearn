import {expect, test} from "@playwright/test";

test("Delta joins after lesson 11 and fits the mobile portrait", async ({page}, testInfo) => {
    await page.setViewportSize({width: 390, height: 844});
    await page.emulateMedia({reducedMotion: "reduce"});
    const delta = page.locator(".companion[data-speaker=delta]");
    // Test the default rotation without overriding it with an authored speaker.
    await page.route("**/api/v1/lessons/csharp-basic/*", async (route) => {
        const response = await route.fetch();
        const lesson = await response.json();
        if (lesson.story) delete lesson.story.lines;
        await route.fulfill({response, json: lesson});
    });
    await page.goto("/learn/csharp-basic/cs-lesson-011");
    await expect(page.getByRole("heading", {name: "Методы", exact: true}).first()).toBeVisible();
    await expect(delta).toHaveCount(0);

    await page.goto("/learn/csharp-basic/cs-lesson-012");
    const portrait = delta.locator(".character-delta");
    await expect(portrait).toBeVisible();
    await expect(portrait).toHaveCSS("width", "48px");
    await expect(portrait).toHaveCSS("height", "48px");
    await expect.poll(() => portrait.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(128);
    await portrait.screenshot({path: testInfo.outputPath("delta-48px.png")});
    await expect(delta.locator(".companion-text")).toHaveText("ВОСТОЧНЫЙ РАЙОН. ТРИ ОКНА СВЕТЯТСЯ.");

    await page.goto("/practice/cs-ex-045");
    await expect(page.getByRole("heading", {name: "Угадай частоту", exact: true})).toBeVisible();
    await expect(delta).toHaveCount(0);

    await page.goto("/licenses");
    await expect(page.locator(".info-notice")).toContainText("characters/delta/delta-*.svg");
});