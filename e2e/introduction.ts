import type { Page } from "@playwright/test";

/** Opens the home page as a visitor who has already passed `/start` and has no progress yet. */
export async function openHomeAfterIntroduction(page: Page) {
  await page.goto("/start");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some(({ name }) => name === "rdlearn-progress"));
  await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("rdlearn-progress");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("settings", "readwrite");
      transaction.objectStore("settings").put({ key: "start", value: { done: true } });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  });
  await page.goto("/");
}
