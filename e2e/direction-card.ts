import {expect, type Page} from "@playwright/test";

/** A direction is folded until the learner opens it, and it folds again after a reload. */
export async function openDirection(page: Page, title: string) {
    const direction = page.locator(".direction-card").filter({hasText: title});
    await expect(async () => {
        if (!(await direction.evaluate(details => (details as HTMLDetailsElement).open)))
            await direction.locator("summary").first().click();
        await expect(direction.locator(".direction-route")).toBeVisible({timeout: 5_000});
    }).toPass();
    return direction;
}
