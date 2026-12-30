import {expect, test} from "@playwright/test";
import {openDirection} from "./direction-card";

test("a direction opens its road map and the locks can be removed", async ({page}) => {
    const roadmap = await openDirection(page, "Fullstack .NET-разработчик");
    await expect(roadmap.getByText(/^Глубокое понимание · модул/)).toBeVisible();
    await expect(roadmap.getByText("Экспертный уровень", {exact: true}).first()).toBeVisible();
    const locked = roadmap.locator('[data-state="locked"]').filter({hasText: "C#:"}).first();
    await expect(locked).toContainText("Откроется после прохождения или зачёта");
    await roadmap.getByRole("button", {name: "Unlock: C#: уверенный код"}).click();
    await expect(roadmap.getByRole("link", {name: "C#: уверенный код"})).toBeVisible();
    await expect(roadmap.getByRole("link", {name: "C#: глубокое понимание"})).toHaveCount(0);
    await page.getByRole("button", {name: "Unlock", exact: true}).click();
    await expect(roadmap.getByRole("link", {name: "C#: глубокое понимание"})).toBeVisible();
    await roadmap.locator('a[href="/learn/csharp-junior?free=1"]').click();
    await expect(page.getByRole("region", {name: "Уровень пока закрыт"})).toHaveCount(0);
    await expect(page.getByRole("region", {name: "Карта курса"}).getByRole("link").first()).toBeVisible();
});

test("one card holds a technology and its page shows every level", async ({page}) => {
    await page.goto("/learn");
    const cards = page.locator(".technology-card");
    await expect(cards.filter({has: page.locator('a[href="/courses/csharp"]')}).getByRole("listitem")).toHaveCount(4);
    await cards.getByRole("link", {name: "Python", exact: true}).click();
    await expect(page.getByRole("heading", {name: "Python", level: 1})).toBeVisible();
    const levels = page.locator(".direction-route > li");
    await expect(levels).toHaveCount(4);
    await expect(levels.last()).toContainText("Уроки этого уровня готовятся");
    await levels.nth(1).getByRole("link", {name: "Открыть уровень 2: Уверенный код"}).click();
    // The level opens the course at its first module.
    await expect(page).toHaveURL(/\/learn\/python-basics#py-strings-files$/);
    await expect(page.locator("#py-strings-files")).toBeInViewport();
    await expect(page.locator("#py-strings-files").getByRole("link").first()).toBeVisible();

    await page.goto("/courses/csharp");
    await expect(levels.nth(1)).toContainText("Откроется после предыдущего");
    await levels.nth(1).getByRole("link", {name: "Unlock"}).click();
    await expect(page.getByRole("region", {name: "Карта курса"}).getByRole("link").first()).toBeVisible();
});

test("the next level waits for the previous one and can be opened by the learner", async ({page}) => {
    await page.goto("/learn/csharp-junior");
    const lock = page.getByRole("region", {name: "Уровень пока закрыт"});
    await expect(lock).toBeVisible();
    const map = page.getByRole("region", {name: "Карта курса"});
    await expect(map.locator("li")).not.toHaveCount(0);
    await expect(map.getByRole("link")).toHaveCount(0);

    await lock.getByRole("link", {name: "Unlock"}).click();
    await expect(lock).toHaveCount(0);
    await expect(map.getByRole("link").first()).toBeVisible();
    await page.goto("/learn/csharp-basic");
    const ladder = page.getByRole("region", {name: "C#", exact: true});
    await expect(ladder).toContainText("Открыто уровней: 1 из 4");
    await expect(ladder).toContainText("Уровень 1. Основы");
    await expect(ladder).toContainText("Уровень 2. Уверенный код");
    await expect(ladder).toContainText("Уровень 3. Глубокое понимание");
    await expect(ladder).toContainText("Уровень 4. Инженерные решения");
});

test("finishing a level leads to the same topics one level higher", async ({page}) => {
    await page.goto("/learn");
    await page.evaluate(async () => {
        const course = await (await fetch("/api/v1/courses/csharp-basic")).json();
        const database = await new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open("rdlearn-progress");
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        const transaction = database.transaction(["lessonProgress", "exerciseProgress"], "readwrite");
        for (const {lessons} of course.modules)
            for (const lesson of lessons) {
                transaction.objectStore("lessonProgress").put({
                    lessonId: lesson.id, contentRevision: 1, lastOpenedAt: 1, completedAt: 1,
                });
                for (const {id, revision} of lesson.exercises)
                    transaction.objectStore("exerciseProgress").put({
                        exerciseId: id, contentRevision: revision, attempts: 1, solutionViewed: false,
                        completedAt: 1, completedRevision: revision, completionSource: "checked",
                    });
            }
        await new Promise((resolve) => {
            transaction.oncomplete = resolve;
        });
        database.close();
    });

    await page.goto("/learn/csharp-basic");
    const step = page.getByRole("region", {name: "Следующий шаг"});
    await step.getByRole("link", {name: "Начать следующий уровень"}).click();
    await expect(page).toHaveURL(/\/learn\/csharp-junior\//);
    await page.goto("/learn/csharp-basic");
    const ladder = page.getByRole("region", {name: "C#", exact: true});
    await expect(ladder).toContainText("Открыто уровней: 2 из 4");
    await expect(ladder.locator('[data-state="done"]')).toHaveCount(1);
});

test("the old practice page opens the playground with every exercise", async ({page}) => {
    await page.goto("/practice");
    await expect(page).toHaveURL(/\/playground$/);
    await page.getByText(/^Задания с проверкой: \d+$/).click();
    await page.getByLabel("Язык").selectOption("python");
    await page.locator(".practice-tasks a").first().click();
    await expect(page).toHaveURL(/\/practice\/py-ex-/);
    await expect(page.getByRole("button", {name: /решение/})).toHaveCount(0);
});

test("a framework branch changes the road map and is remembered", async ({page}) => {
    const roadmap = await openDirection(page, "Frontend-разработчик");
    await expect(roadmap.locator(".direction-title").getByText("React", {exact: true})).toBeVisible();
    await page.getByRole("radio", {name: "Vue"}).check({force: true});
    await page.reload();
    await expect(page.getByRole("radio", {name: "Vue"})).toBeChecked();
    await expect(roadmap.locator(".direction-title").getByText("Vue", {exact: true})).toBeVisible();
    await expect(roadmap.locator(".direction-title").getByText("React", {exact: true})).toHaveCount(0);
});

test("every fork of a direction keeps its own choice", async ({page}) => {
    const titles = (await openDirection(page, "Fullstack Python-разработчик")).locator(".direction-title");
    await expect(titles.getByText("FastAPI: серверы на Python")).toBeVisible();
    await page.getByRole("radio", {name: "Django"}).check({force: true});
    await page.getByRole("radio", {name: "Vue"}).check({force: true});
    await page.reload();
    await expect(titles.getByText("Django", {exact: true})).toBeVisible();
    await expect(titles.getByText("Vue", {exact: true})).toBeVisible();
    await expect(titles.getByText("FastAPI: серверы на Python")).toHaveCount(0);
});

test("the catalog shows and finds courses that are still being written", async ({page}) => {
    await page.goto("/learn");
    await page.getByText(/^Готовятся: \d+$/).first().click();
    await page.getByLabel("Поиск по курсам").fill("flask");
    await expect(page.getByText("Flask", {exact: true})).toBeVisible();
});
