import { expect, test, type Page } from "@playwright/test";

const lessonId = "cs-lesson-011";
const completedAt = 123456789;

interface SavedLessonProgress {
  lessonId: string;
  lastOpenedAt: number;
  contentRevision: number;
  completedAt?: number;
}

async function readLessonProgress(page: Page) {
  return page.evaluate(async (id: string) => {
    const request = indexedDB.open("rdlearn-progress");
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction("lessonProgress", "readonly");
    const progress = await new Promise<SavedLessonProgress | undefined>(
      (resolve, reject) => {
        const read = transaction.objectStore("lessonProgress").get(id);
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      },
    );
    database.close();
    return progress;
  }, lessonId);
}

async function markLessonCompleted(page: Page) {
  await page.evaluate(
    async ({ id, completionTime }: { id: string; completionTime: number }) => {
      const request = indexedDB.open("rdlearn-progress");
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const transaction = database.transaction("lessonProgress", "readwrite");
      const store = transaction.objectStore("lessonProgress");
      const progress = await new Promise<SavedLessonProgress | undefined>(
        (resolve, reject) => {
          const read = store.get(id);
          read.onsuccess = () => resolve(read.result);
          read.onerror = () => reject(read.error);
        },
      );
      if (!progress) throw new Error("Lesson progress was not created.");
      store.put({ ...progress, completedAt: completionTime });
      await new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
      database.close();
    },
    { id: lessonId, completionTime: completedAt },
  );
}

test("legacy lesson URLs redirect without moving saved progress to the slug", async ({
  page,
}) => {
  await page.goto("/learn/csharp-basic/methods");
  await expect(
    page.getByRole("heading", { name: "Методы", exact: true }),
  ).toBeVisible();
  await expect.poll(() => readLessonProgress(page)).toMatchObject({ lessonId });
  await markLessonCompleted(page);

  await page.goto("/learn/csharp-basic/cs-lesson-011");
  await expect(page).toHaveURL(/\/learn\/csharp-basic\/methods$/);
  await expect(
    page.getByRole("heading", { name: "Методы", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() => readLessonProgress(page))
    .toMatchObject({
      lessonId,
      completedAt,
    });
});
