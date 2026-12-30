import {expect, type Locator, test} from "@playwright/test";
import type {CoursePackage} from "../apps/web/src/learning/content/preview-content";
import {planModuleCheck} from "../apps/web/src/learning/review/module-check";
import {openDirection} from "./direction-card";

const nextLevel = (direction: Locator) => direction.getByRole("listitem").filter({has: direction.page().getByText("C#: уверенный код", {exact: true})});

test("verified module results open the next course without marking all lessons complete", async ({page}) => {
    const response = await page.request.get("/api/v1/courses/csharp-basic");
    expect(response.ok()).toBeTruthy();
    const course: CoursePackage = await response.json();
    const evidence = course.modules.map(module => {
        const plan = planModuleCheck(module);
        if (!plan) throw new Error("Missing check for " + module.id);
        return {moduleId: module.id, exerciseId: plan.exercise.id, exerciseRevision: plan.exercise.revision};
    });
    const dotnet = await openDirection(page, "Fullstack .NET-разработчик");
    await expect(nextLevel(dotnet).getByText(/Откроется после прохождения или зачёта: C#: основы/)).toBeVisible();
    await page.evaluate(async ({course, evidence}) => {
        const database = await new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open("rdlearn-progress");
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        try {
            await new Promise<void>((resolve, reject) => {
                const tx = database.transaction(["moduleChecks", "exerciseProgress"], "readwrite");
                tx.oncomplete = () => resolve();
                tx.onabort = () => reject(tx.error);
                for (const entry of evidence) {
                    tx.objectStore("moduleChecks").put({
                        ...entry, courseId: course.id, passed: true, updatedAt: 1,
                        assessmentRevision: course.assessmentRevision, creditRevision: course.creditRevision,
                    });
                    tx.objectStore("exerciseProgress").put({
                        exerciseId: entry.exerciseId, contentRevision: entry.exerciseRevision,
                        completedRevision: entry.exerciseRevision, completedAt: 1, completionSource: "checked",
                        attempts: 1, solutionViewed: false,
                    });
                }
            });
        } finally {
            database.close();
        }
    }, {course, evidence});
    await page.reload();
    await expect(dotnet.getByText("Знания подтверждены проверкой")).toBeVisible();
    await expect(dotnet.getByRole("link", {name: "C#: уверенный код"})).toBeVisible();
    await expect(page.getByRole("region", {name: "Прогресс направления"})).toContainText(/Пройдено уроков: 0 из/);
});

test("self credit opens the shared next course in both pilot directions", async ({page}) => {
    await page.goto("/learn/csharp-intermediate");
    await expect(page.getByRole("heading", {name: "C#: глубокое понимание", exact: true})).toBeVisible();
    const directions = ["Fullstack .NET-разработчик", "Unity-разработчик"];
    for (const title of directions) {
        const route = await openDirection(page, title);
        await expect(nextLevel(route).getByText(/Откроется после прохождения или зачёта: C#: основы/)).toBeVisible();
        await expect(route.getByRole("link", {name: "C#: уверенный код"})).toHaveCount(0);
    }
    const dotnet = await openDirection(page, directions[0]);
    await dotnet.getByText("Уже знаю", {exact: true}).first().click();
    await expect(dotnet.getByText("Проверить знания по всем модулям").first()).toBeVisible();
    await dotnet.getByRole("button", {name: "Зачесть без проверки"}).first().click();
    await dotnet.getByRole("button", {name: "Подтвердить зачёт"}).click();
    for (const title of directions) {
        const route = await openDirection(page, title);
        await expect(route.getByText("Зачтено без проверки", {exact: true})).toBeVisible();
        await expect(route.getByRole("link", {name: "C#: уверенный код"})).toBeVisible();
        await expect(route).toContainText("В подготовке");
    }
    await page.reload();
    await expect(page.locator(".direction-route").getByText("Зачтено без проверки", {exact: true})).toBeVisible();
});
