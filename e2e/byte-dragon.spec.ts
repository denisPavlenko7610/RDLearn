import { expect, test, type Page } from "@playwright/test";
import { openHomeAfterIntroduction } from "./introduction";

const dragon = ".home-hero .byte-dragon";

async function setTabHidden(page: Page, hidden: boolean) {
  await page.evaluate((value) => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
}

/** Runs the page clock for two minutes and tells whether the dragon has moved. */
async function movesWithinTwoMinutes(page: Page): Promise<boolean> {
  for (let second = 0; second < 120; second++) {
    await page.clock.runFor(1000);
    if ((await page.locator(dragon).getAttribute("data-action")) !== null) {
      return true;
    }
  }
  return false;
}

test("Byte sits beside the main action without covering it at any width", async ({
  page,
}) => {
  for (const look of ["anime", "manga", "classic"]) {
    for (const width of [360, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await openHomeAfterIntroduction(page);
      await page.evaluate(
        (value) => localStorage.setItem("rdlearn.look", value),
        look,
      );
      await page.reload();
      await expect(page.locator(dragon)).toBeVisible();
      await expect(page.locator(dragon)).toHaveAttribute("aria-hidden", "true");
      const overlaps = await page.evaluate((selector) => {
        const box = document.querySelector(selector)!.getBoundingClientRect();
        const others = document.querySelectorAll(
          ".home-hero a, .home-hero h1, .home-hero p",
        );
        return [...others]
          .filter((element) => {
            const other = element.getBoundingClientRect();
            return (
              other.left < box.right &&
              other.right > box.left &&
              other.top < box.bottom &&
              other.bottom > box.top
            );
          })
          .map((element) => element.textContent);
      }, dragon);
      expect(overlaps, `${look}, ${width}px`).toEqual([]);
      const outside = await page.evaluate((selector) => {
        const box = document.querySelector(selector)!.getBoundingClientRect();
        const banner = document
          .querySelector(".home-hero-copy")!
          .getBoundingClientRect();
        return box.left < banner.left || box.right > banner.right;
      }, dragon);
      expect(outside, `${look}, ${width}px`).toBe(false);
    }
  }
});

test("Byte moves at rest and stops in a hidden tab, by the setting and by the system preference", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.install();
  await openHomeAfterIntroduction(page);
  await expect(page.locator(dragon)).toBeVisible();
  expect(await movesWithinTwoMinutes(page)).toBe(true);

  await setTabHidden(page, true);
  await expect(page.locator(dragon)).not.toHaveAttribute("data-action");
  expect(await movesWithinTwoMinutes(page)).toBe(false);
  await setTabHidden(page, false);
  expect(await movesWithinTwoMinutes(page)).toBe(true);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(dragon)).not.toHaveAttribute("data-action");
  expect(await movesWithinTwoMinutes(page)).toBe(false);
  await page.emulateMedia({ reducedMotion: "no-preference" });

  await page.goto("/settings");
  await page.getByRole("checkbox", { name: "Показывать анимации" }).uncheck();
  await page.goto("/");
  await expect(page.locator(dragon)).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  expect(await movesWithinTwoMinutes(page)).toBe(false);
});
