import {expect, test} from "@playwright/test";

test("the new station crew uses the same portrait layout as existing characters", async ({
                                                                                             page,
                                                                                         }) => {
    await page.setViewportSize({width: 390, height: 844});
    await page.emulateMedia({reducedMotion: "reduce"});
    // Authored dialogue takes precedence over the exercise number.
    for (const name of ["mira", "zoya", "timur"]) {
        await page.route("**/api/v1/exercises/cs-ex-001", async (route) => {
            const response = await route.fetch();
            const exercise = await response.json();
            exercise.lesson.storyLines[0].speaker = name;
            await route.fulfill({response, json: exercise});
        }, {times: 1});
        await page.goto("/practice/cs-ex-001");
        const portrait = page.locator(
            `.companion[data-speaker="${name}"] .character-${name}`,
        );
        await expect(portrait).toBeVisible();
        await expect(portrait.locator("..")).toHaveCSS("width", "48px");
        await expect
            .poll(() =>
                portrait.evaluate((img: HTMLImageElement) => img.naturalWidth),
            )
            .toBeGreaterThan(0);
    }
    await page.goto("/licenses");
    await expect(page.locator(".info-notice")).toContainText("characters/zoya/");
    await expect(page.locator(".info-notice")).toContainText(
        "characters/timur/",
    );
});