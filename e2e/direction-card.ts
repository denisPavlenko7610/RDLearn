import {expect, type Page} from "@playwright/test";
import dotnetTrack from "../content/tracks/backend-dotnet.json" with {type: "json"};

export const dotnetTitle = dotnetTrack.title;

/** Opens the road map of a direction from the catalog and returns the list of its courses. */
export async function openDirection(page: Page, title: string) {
    await page.goto("/learn");
    await page.locator(".direction-card").getByRole("link", {name: title, exact: true}).click();
    await expect(page.getByRole("heading", {name: title, level: 1})).toBeVisible();
    const route = page.locator(".direction-route");
    await expect(route).toBeVisible();
    return route;
}
