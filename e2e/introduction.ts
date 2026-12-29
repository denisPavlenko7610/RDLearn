import type { Page } from "@playwright/test";

/** Saves a record the way the site would have left it on the previous visit. */
async function saveProgress(page: Page, store: string, record: object) {
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some(({ name }) => name === "rdlearn-progress"));
  await page.evaluate(async ({ store, record }) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("rdlearn-progress");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(store, "readwrite");
      transaction.objectStore(store).put(record);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  }, { store, record });
}

/** Opens the home page as a visitor who has already passed `/start` and has no progress yet. */
export async function openHomeAfterIntroduction(page: Page) {
  await page.goto("/start");
  await saveProgress(page, "settings", { key: "start", value: { done: true } });
  await page.goto("/");
}

/** Marks a lesson as finished. */
export async function finishLesson(page: Page, lessonId: string) {
  await saveProgress(page, "lessonProgress", { lessonId, contentRevision: 1, lastOpenedAt: 1, completedAt: 2 });
}
