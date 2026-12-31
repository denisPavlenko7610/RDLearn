import { expect, test } from "@playwright/test";

async function seedJournalProgress(page: import("@playwright/test").Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("rdlearn-progress");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction(
            ["lessonProgress", "achievementEvents"],
            "readwrite",
          );
          const now = Date.now();
          transaction.objectStore("lessonProgress").put({
            lessonId: "cs-lesson-001",
            contentRevision: 4,
            lastOpenedAt: now,
            completedAt: now,
          });
          transaction.objectStore("achievementEvents").put({
            type: "module-completed",
            objectId: "awakening",
            occurredAt: now,
            xp: 50,
          });
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.onerror = () => reject(transaction.error);
        };
      }),
  );
}

test("progress journal reveals completed stories but not future scene details", async ({
  page,
}) => {
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Статистика" })).toBeVisible();
  await seedJournalProgress(page);
  await page.reload();

  const journal = page.locator(".progress-shift-journal");
  await expect(
    journal.getByRole("heading", { name: "Журнал смены" }),
  ).toBeVisible();
  await expect(journal).toContainText("На первом перроне зажигается свет.");
  await expect(journal).toContainText(
    "Есть ответ! Зажёгся первый фонарь первого перрона.",
  );
  await expect(journal.locator(".progress-journal-upcoming")).toHaveCount(4);
  await expect(journal).not.toContainText(
    "Шум в динамике складывается в слова.",
  );
});

test("progress journal is absent when story mode is disabled", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("rdlearn.story-mode", "false");
  });
  await page.goto("/progress");

  await expect(page.getByRole("heading", { name: "Статистика" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Журнал смены" })).toHaveCount(
    0,
  );
});
