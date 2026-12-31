import { expect, test, type Page } from "@playwright/test";

async function seedJournalProgress(page: Page) {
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

async function readJournalScenes(page: Page) {
  return page.evaluate(async () => {
    const manifestResponse = await fetch("/api/v1/courses");
    if (!manifestResponse.ok) throw new Error("Course catalog request failed.");
    const manifest = (await manifestResponse.json()) as {
      courses: { id: string; availability: string }[];
    };
    const courses = await Promise.all(
      manifest.courses
        .filter((course) => course.availability !== "in-preparation")
        .map(async (course) => {
          const response = await fetch(
            "/api/v1/courses/" + encodeURIComponent(course.id),
          );
          if (!response.ok) throw new Error("Course package request failed.");
          return (await response.json()) as {
            modules: {
              id: string;
              completion?: { scene?: unknown[] };
            }[];
          };
        }),
    );

    return courses.flatMap((course) =>
      course.modules.flatMap((module) =>
        module.completion?.scene?.length
          ? [{ moduleId: module.id, entries: module.completion.scene }]
          : [],
      ),
    );
  });
}

test("progress journal reveals completed stories but not future scene details", async ({
  page,
}) => {
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Статистика" })).toBeVisible();
  const scenes = await readJournalScenes(page);
  const completedScene = scenes.find(
    (scene) => scene.moduleId === "awakening",
  );
  expect(completedScene).toBeDefined();
  const upcomingScenes = scenes.filter(
    (scene) => scene.moduleId !== "awakening",
  );
  expect(upcomingScenes.length).toBeGreaterThan(0);
  const hiddenText = "Шум в динамике складывается в слова.";
  expect(
    upcomingScenes.some((scene) =>
      JSON.stringify(scene.entries).includes(hiddenText),
    ),
  ).toBe(true);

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
  await expect(journal.locator(".progress-journal-upcoming")).toHaveCount(
    upcomingScenes.length,
  );
  await expect(journal).not.toContainText(hiddenText);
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
