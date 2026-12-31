import {expect, test} from "@playwright/test";
import {openHomeAfterIntroduction} from "./introduction";

test("the city lights only exercises solved for their current revision and goes dark after reset", async ({page}) => {
    await openHomeAfterIntroduction(page);
    await page.setViewportSize({width: 360, height: 780});
    await page.goto("/learn/csharp-basic");
    const city = page.getByRole("region", {name: "Огни «Горизонта»"});
    await expect(city.getByRole("button")).toHaveCount(46);
    await expect(city.locator('[data-lit="true"]')).toHaveCount(0);

    const revisions = await page.evaluate(async () => {
        const ids = ["cs-ex-001", "cs-ex-002", "cs-ex-045"];
        return await Promise.all(ids.map(async (id) => {
            const response = await fetch(`/api/v1/exercises/${id}`);
            if (!response.ok) throw new Error(String(response.status));
            const {revision} = await response.json();
            return {id, revision};
        }));
    });
    await page.evaluate(async (exercises) => {
        const database = await new Promise<IDBDatabase>((resolve, reject) => {
            const opening = indexedDB.open("rdlearn-progress");
            opening.onsuccess = () => resolve(opening.result);
            opening.onerror = () => reject(opening.error);
        });
        await new Promise<void>((resolve, reject) => {
            const transaction = database.transaction("exerciseProgress", "readwrite");
            transaction.oncomplete = () => resolve();
            transaction.onabort = () => reject(transaction.error);
            for (const {id, revision} of exercises) {
                transaction.objectStore("exerciseProgress").put({
                    exerciseId: id,
                    contentRevision: revision,
                    completedRevision: id === "cs-ex-002" ? revision - 1 : revision,
                    attempts: 1,
                    solutionViewed: false,
                    completedAt: Date.now(),
                    completionSource: "checked",
                });
            }
        });
        database.close();
    }, revisions);

    await page.reload();
    await expect(city.locator('[data-lit="true"]')).toHaveCount(2);
    const signal = city.getByRole("button", {name: "Кафе у перрона, окно 1: горит. Задание «Сигнал»"});
    await signal.focus();
    await page.keyboard.press("Enter");
    await expect(signal).toHaveAttribute("aria-pressed", "true");
    await expect(city.getByRole("link", {name: "«Сигнал»"})).toHaveAttribute("href", "/practice/cs-ex-001");
    await expect(city.getByRole("button", {name: /окно 2: не горит.*Журнал/})).toBeVisible();
    await expect(city.getByRole("button", {name: /Антенна: горит/})).toBeVisible();
    expect(await city.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);

    await page.goto("/settings");
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", {name: /сбросить данные обучения/i}).click();
    await expect(page.getByRole("status").filter({hasText: /данные обучения удалены/i})).toBeVisible();
    await page.goto("/learn/csharp-basic");
    await expect(city.getByRole("button")).toHaveCount(46);
    await expect(city.locator('[data-lit="true"]')).toHaveCount(0);
});