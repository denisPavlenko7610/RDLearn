import {expect, test, type Locator, type Page} from "@playwright/test";
import {finishLesson, openHomeAfterIntroduction} from "./introduction";

async function tabTo(page: Page, target: Locator) {
    await target.waitFor({state: "visible"});
    for (let attempt = 0; attempt < 60; attempt += 1) {
        if (
            await target.evaluate((element) => element === document.activeElement)
        ) {
            await expect(target).toHaveCSS("outline-style", "solid");
            return;
        }
        await page.keyboard.press("Tab");
    }

    throw new Error("Keyboard navigation did not reach the expected control.");
}

function nextButton(page: Page) {
    return page.getByRole("button", {name: "Дальше", exact: true});
}

/** A chapter opens after all the small steps of the previous one. */
async function openChapter(page: Page, name: string) {
    // A heading of a closed chapter has no role, only its text.
    const heading = page.locator(`h2:text-is("${name}")`);
    await expect(heading).toBeAttached();
    while (!(await heading.isVisible())) await nextButton(page).click();
    await expect(heading).toBeFocused();
}

async function openAllSteps(page: Page) {
    const nextButton = page.getByRole("button", {name: "Дальше", exact: true});
    await expect(nextButton).toBeVisible();
    while (await nextButton.isVisible()) await nextButton.click();
}

test("learner completes the first C# exercise in the browser runtime", async ({
                                                                                  page,
                                                                              }) => {
    await page.goto("/learn");
    await page.getByRole("searchbox", {name: "Поиск по курсам"}).fill("csharp-basic");
    await page.locator('.course-cards a[href="/learn/csharp-basic"]').click();
    await expect(page.getByRole("heading", {name: "C#: основы"})).toBeVisible();

    await page.getByRole("link", {name: "Вывод в консоль: Console.WriteLine"}).click();
    await expect(
        page.getByRole("heading", {name: "Вывод в консоль: Console.WriteLine"}),
    ).toBeVisible();

    const exerciseLink = page.getByRole("link", {name: "Сигнал", exact: true});
    await expect(exerciseLink).toBeHidden();
    await openAllSteps(page);
    await exerciseLink.click();
    await expect(page.getByRole("heading", {name: "Сигнал"})).toBeVisible();

    const checkButton = page.getByRole("button", {name: /Проверить/});
    await expect(checkButton).toBeEnabled({timeout: 360_000});
    const editor = page.locator(".monaco-editor .view-lines");
    await expect(editor).toBeVisible();
    await editor.click();
    // Monaco follows the browser's user agent, and Playwright WebKit reports macOS.
    const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
    await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
    // insertText skips Monaco's suggestions, which can rewrite typed code.
    await page.keyboard.insertText('Console.WriteLine("WRONG");');
    await checkButton.click();

    await expect(page.locator(".result-state")).toHaveText("ЕСТЬ РАСХОЖДЕНИЯ");
    await editor.click();
    await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
    await page.keyboard.insertText('Console.WriteLine("READY");');
    await checkButton.click();

    await expect(page.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
    await expect(page.locator(".stdout")).toHaveText("READY");
    await expect(page.locator(".achievement-announcement")).toContainText(
        "После ошибки",
        {timeout: 15_000},
    );
    await expect(page.getByText("Попыток: 2")).toBeVisible();
    await expect(page.getByText("XP за задачу: 10")).toBeVisible();

    await page.getByRole("link", {name: "Следующее задание: Журнал"}).click();
    await expect(page.getByRole("heading", {name: "Журнал"})).toBeVisible();

    // Every page must give the same answer to "what now?".
    await page.goto("/");
    await expect(page.getByRole("heading", {level: 1})).toHaveText("Журнал");
    await expect(page.locator("main .button-primary")).toHaveAttribute("href", "/practice/cs-ex-002");

    for (const path of [
        "/learn/csharp-basic",
        "/learn/csharp-basic/cs-lesson-001",
    ]) {
        await page.goto(path);
        const step = page.getByRole("region", {name: "Следующий шаг"});
        await expect(step.locator("strong")).toHaveText("Журнал");
        await expect(step.getByRole("link")).toHaveAttribute(
            "href",
            "/practice/cs-ex-002",
        );
    }
});

test("deep links open directly and survive reload", async ({page}) => {
    const routes = [
        {path: "/learn", heading: "Все курсы"},
        {path: "/learn/csharp-basic", heading: "C#: основы"},
        {
            path: "/learn/csharp-basic/first-output",
            heading: "Вывод в консоль: Console.WriteLine",
        },
        {path: "/practice/cs-ex-001", heading: "Сигнал"},
    ];

    for (const route of routes) {
        const response = await page.goto(route.path);
        expect(response?.status()).toBe(200);
        await expect(
            page.getByRole("heading", {name: route.heading, exact: true}),
        ).toBeVisible();

        const reloadResponse = await page.reload();
        expect([200, 304]).toContain(reloadResponse?.status());
        await expect(
            page.getByRole("heading", {name: route.heading, exact: true}),
        ).toBeVisible();
    }
});

test("keyboard navigation keeps visible focus through learning controls", async ({
                                                                                     page,
                                                                                 }, testInfo) => {
    const isWebKit = testInfo.project.name === "webkit";
    await page.setViewportSize({width: 390, height: 844});
    await page.goto(isWebKit ? "/practice/cs-ex-001" : "/learn/csharp-basic");

    if (!isWebKit) {
        const catalogLink = page
            .getByRole("navigation", {name: "Путь к странице"})
            .getByRole("link", {name: "Все курсы", exact: true});
        await tabTo(page, catalogLink);
        const lessonLink = page.getByRole("link", {
            name: "Вывод в консоль: Console.WriteLine",
            exact: true,
        });
        await tabTo(page, lessonLink);
        await page.keyboard.press("Enter");
        await expect(
            page.getByRole("heading", {name: "Вывод в консоль: Console.WriteLine", exact: true}),
        ).toBeVisible();

        const nextButton = page.getByRole("button", {name: "Дальше", exact: true});
        while (await nextButton.isVisible()) {
            await tabTo(page, nextButton);
            await page.keyboard.press("Enter");
            await expect(page.locator("h2:focus, .lesson-piece:focus")).toBeVisible();
        }

        const exerciseLink = page.getByRole("link", {
            name: "Сигнал",
            exact: true,
        });
        await tabTo(page, exerciseLink);
        await page.keyboard.press("Enter");
        await expect(
            page.getByRole("heading", {name: "Сигнал", exact: true}),
        ).toBeVisible();
    }

    const codePanel = page.getByRole("button", {name: "Код", exact: true});
    await tabTo(page, codePanel);
    await page.keyboard.press("Enter");
    await expect(codePanel).toHaveAttribute("aria-pressed", "true");
    await expect(codePanel).toBeFocused();

    const resultPanel = page.getByRole("button", {
        name: "Результат",
        exact: true,
    });
    await tabTo(page, resultPanel);
    await page.keyboard.press("Enter");
    await expect(resultPanel).toHaveAttribute("aria-pressed", "true");
    await expect(resultPanel).toBeFocused();
});

test("reduced motion preference minimizes interface animations", async ({
                                                                            page,
                                                                        }) => {
    await page.emulateMedia({reducedMotion: "no-preference"});
    await page.goto("/learn");
    await page.evaluate(() => {
        const spinner = document.createElement("span");
        spinner.className = "spinner";
        spinner.style.transitionDuration = "2s";
        document.body.append(spinner);
    });

    const normalMotionDurations = await page
        .locator(".spinner")
        .evaluate((spinner) => {
            const style = getComputedStyle(spinner);
            return {
                animation: style.animationDuration,
                transition: style.transitionDuration,
            };
        });
    expect(normalMotionDurations.animation).toBe("0.7s");
    expect(normalMotionDurations.transition).toBe("2s");

    await page.emulateMedia({reducedMotion: "reduce"});
    const reducedAnimation = await page
        .locator(".spinner")
        .evaluate((spinner) => {
            const style = getComputedStyle(spinner);
            return {
                duration: Number.parseFloat(style.animationDuration),
                iterations: style.animationIterationCount,
                transition: Number.parseFloat(style.transitionDuration),
            };
        });
    expect(reducedAnimation.duration).toBeLessThan(0.001);
    expect(reducedAnimation.iterations).toBe("1");
    expect(reducedAnimation.transition).toBeLessThan(0.001);
});

test("runner reports a network failure and recovers when runtime assets return", async ({
                                                                                            browserName,
                                                                                            context,
                                                                                            page,
                                                                                        }) => {
    test.skip(
        browserName !== "chromium",
        "Firefox and WebKit do not reliably surface aborted WebAssembly worker requests",
    );
    let networkUnavailable = true;
    let blockedRuntimeAssets = 0;
    await context.route("http://127.0.0.1:5174/**", async (route) => {
        const url = new URL(route.request().url());
        if (/\.(wasm|dll|dat)$/i.test(url.pathname) && networkUnavailable) {
            blockedRuntimeAssets += 1;
            await route.abort("internetdisconnected");
            return;
        }
        await route.continue();
    });

    await page.goto("/practice/cs-ex-001");
    await page.locator(".monaco-editor .view-lines").click();
    await expect(page.getByText("Не удалось загрузить среду C#.")).toBeVisible();
    await expect(
        page.getByRole("button", {name: "Повторить загрузку"}),
    ).toBeVisible();
    expect(blockedRuntimeAssets).toBeGreaterThan(0);

    networkUnavailable = false;
    await page.getByRole("button", {name: "Повторить загрузку"}).click();
    await expect(page.locator(".runtime-status.online")).toBeVisible({timeout: 360_000});
});

test("runner startup failure offers a retry that restores the runtime", async ({
                                                                                   page,
                                                                               }) => {
    const runnerOrigin = "http://127.0.0.1:5174";
    await page.goto("/practice/cs-ex-001");
    await expect(page.locator("iframe.runner-frame")).toHaveCount(0);
    // A late "ready" would clear the simulated failure, so let startup finish first.
    await loadRunner(page);
    await page.evaluate((origin) => {
        const frame = document.querySelector("iframe.runner-frame");
        const event = new MessageEvent("message", {
            data: {channel: "rdlearn-runner-v2", type: "startup-failure"},
            origin,
        });
        Object.defineProperty(event, "source", {value: frame?.contentWindow});
        window.dispatchEvent(event);
    }, runnerOrigin);

    await expect(page.getByText("Не удалось загрузить среду C#.")).toBeVisible();
    await page.getByRole("button", {name: "Повторить загрузку"}).click();
    await expect(page.locator(".runtime-status.online")).toBeVisible({timeout: 360_000});
});

test("runner ignores parent messages carrying a third-party origin", async ({
                                                                                page,
                                                                            }) => {
    await openHomeAfterIntroduction(page);
    const runnerUrl = "http://127.0.0.1:5174/";
    const runnerNavigation = page.waitForEvent(
        "framenavigated",
        (frame) => frame.url() === runnerUrl,
    );

    await page.evaluate((runnerUrl) => {
        document.body.dataset.runnerMessages = "[]";
        window.addEventListener("message", (event) => {
            if (event.origin !== "http://127.0.0.1:5174") return;
            const messages = JSON.parse(
                document.body.dataset.runnerMessages ?? "[]",
            ) as unknown[];
            messages.push(event.data);
            document.body.dataset.runnerMessages = JSON.stringify(messages);
        });

        const runner = document.createElement("iframe");
        runner.id = "runner-origin-test";
        runner.src = runnerUrl;
        document.body.append(runner);
    }, runnerUrl);

    const runnerFrame = await runnerNavigation;
    await runnerFrame.waitForLoadState();
    await runnerFrame.evaluate(() => {
        const message = new MessageEvent("message", {
            data: {channel: "rdlearn-runner-v2", type: "hello"},
            origin: "http://127.0.0.1:5175",
        });
        Object.defineProperty(message, "source", {value: window.parent});
        window.dispatchEvent(message);
    });

    await page.waitForTimeout(250);
    expect(await page.locator("body").getAttribute("data-runner-messages")).toBe(
        "[]",
    );
});

test("playground runs the starter and the learner's own program", async ({
                                                                             page,
                                                                         }) => {
    await page.goto("/playground");
    const runButton = page.getByRole("button", {name: /Запустить/});
    await expect(runButton).toBeEnabled({timeout: 360_000});
    await expect(page.getByRole("button", {name: /Проверить/})).toHaveCount(0);

    await runButton.click();
    await expect(page.locator(".stdout")).toHaveText("Hello, RDLearn!");

    await page.locator(".monaco-editor .view-lines").click();
    // Monaco follows the browser's user agent, and Playwright WebKit reports macOS.
    const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
    await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
    await page.keyboard.insertText(
        'Console.Write("Сумма: "); Console.WriteLine(19 + 23);',
    );
    await runButton.click();
    await expect(page.locator(".stdout")).toHaveText("Сумма: 42");
});

test("lesson example runs, can be edited, and quiz explains the answer", async ({
                                                                                    browser,
                                                                                }) => {
    // A Russian browser must still print decimals the way the lesson shows them.
    const context = await browser.newContext({locale: "ru-RU"});
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:5173/learn/csharp-basic/cs-lesson-003");
    await expect(page.locator("iframe.runner-frame")).toHaveCount(0);

    await openChapter(page, "Четыре типа на каждый день");
    const example = page.locator(".lesson-example").first();
    await example.getByRole("button", {name: /Запустить/}).click();
    await expect(example.locator(".lesson-example-output")).toHaveText(
        "A7\n80\n2.5\nTrue",
        {timeout: 360_000},
    );

    await example.getByRole("button", {name: "Изменить"}).click();
    await example.getByRole("textbox").fill("Console.WriteLine(1.5 + 1);");
    await example.getByRole("button", {name: /Запустить/}).click();
    await expect(example.locator(".lesson-example-output")).toHaveText("2.5");

    await example.getByRole("textbox").fill('Console.WriteLine(int.Parse("12a"));');
    await example.getByRole("button", {name: /Запустить/}).click();
    await expect(
        example.getByText("Текст не получилось превратить в число."),
    ).toBeVisible();
    await expect(example.locator(".program-error pre")).toBeHidden();
    await example.getByText("Техническое сообщение").click();
    await expect(example.locator(".program-error pre")).toContainText(
        "FormatException",
    );

    // Leaving a step must not reset its example.
    await nextButton(page).click();
    await page.getByRole("button", {name: "Назад"}).click();
    await expect(example).toBeHidden();
    await openChapter(page, "Четыре типа на каждый день");
    await expect(example.getByRole("textbox")).toHaveValue(/12a/);
    await page.getByRole("button", {name: "Показать урок целиком"}).click();
    const quiz = page.locator(".lesson-quiz").filter({hasText: "телефонного номера"});
    await quiz.getByRole("button", {name: "double"}).click();
    await expect(quiz.getByText(/Не совсем/)).toBeVisible();
    await quiz.getByRole("button", {name: "string"}).click();
    await expect(quiz.getByText(/Верно/)).toBeVisible();
    await context.close();
});

test("a lesson opens step by step and remembers the place", async ({page}) => {
    const lesson = "/learn/csharp-basic/cs-lesson-002";
    const heading = (name: string) =>
        page.getByRole("heading", {name, exact: true});
    const nextButton = page.getByRole("button", {name: "Дальше", exact: true});
    await page.setViewportSize({width: 360, height: 740});
    await page.goto(lesson);

    const position = page.locator(".lesson-steps");
    await expect(position).toContainText(/Глава 1 из \d+/);
    await expect(heading("Создать и положить")).toBeHidden();
    await expect(heading("Задания")).toBeHidden();

    await openChapter(page, "Создать и положить");
    await expect(heading("Создать и положить")).toBeInViewport();
    // One chapter on the screen: the next one takes the place of the previous.
    await expect(heading("Коробка с подписью")).toBeHidden();
    // The steps of a chapter come one under another.
    const pieces = page.locator(".lesson-piece:visible");
    await expect(pieces).toHaveCount(0);
    await nextButton.click();
    await expect(pieces).toHaveCount(1);
    await expect(pieces).toBeFocused();
    await expect(pieces).toBeInViewport();
    await expect(heading("Создать и положить")).toBeVisible();
    await page.getByRole("button", {name: "Назад"}).click();
    await expect(heading("Коробка с подписью")).toBeVisible();
    await expect(heading("Создать и положить")).toBeHidden();
    // What was opened stays open after a return.
    await nextButton.click();
    await expect(pieces).toHaveCount(1);
    await openChapter(page, "Знак = не значит «равно»");
    await nextButton.click();
    await expect(page.locator(".lesson-piece:focus")).toBeVisible();

    // Reload only after the place is committed to IndexedDB.
    const stepId = await page.evaluate(() => document.activeElement?.id);
    await expect
        .poll(() =>
            page.evaluate(async (key: string) => {
                const database = await new Promise<IDBDatabase>((resolve, reject) => {
                    const opening = indexedDB.open("rdlearn-progress");
                    opening.onsuccess = () => resolve(opening.result);
                    opening.onerror = () => reject(opening.error);
                });
                return await new Promise<string | undefined>((resolve, reject) => {
                    const reading = database
                        .transaction("settings")
                        .objectStore("settings")
                        .get(key);
                    reading.onsuccess = () => resolve(reading.result?.value);
                    reading.onerror = () => reject(reading.error);
                });
            }, "lesson-place:cs-lesson-002"),
        )
        .toBe(stepId);

    const chapter = /Глава \d+ из \d+/.exec(await position.innerText())![0];
    await page.reload();
    await expect(position).toContainText(chapter);
    await expect(pieces).toHaveCount(1);
    await expect(pieces).toBeInViewport();
    await expect(heading("Сломай и почини")).toBeHidden();

    // A link to a section opens it, both on load and on the open page.
    await page.goto(lesson + "#" + encodeURIComponent("сломай-и-почини"));
    await expect(heading("Сломай и почини")).toBeInViewport();
    await page.setViewportSize({width: 1440, height: 900});
    // The topics of the course stay beside the lesson, the current one is marked.
    await expect(
        page.getByRole("navigation", {name: "Темы курса"}).locator('[aria-current="page"]'),
    ).toContainText("1.2");
    await openChapter(page, "Что запомнить");
    await expect(heading("Что запомнить")).toBeInViewport();

    await nextButton.click();
    await expect(heading("Задания")).toBeFocused();
    await expect(nextButton).toHaveCount(0);
    await page.getByRole("button", {name: "На сегодня хватит"}).click();
    await expect(page.getByText(/сайт запомнит место/)).toBeVisible();
    await page.reload();
    await expect(position).toContainText(/Глава (\d+) из \1(?!\d)/);

    // The whole view is a preference for every lesson.
    await page.getByRole("button", {name: "Показать урок целиком"}).click();
    await page.goto("/learn/csharp-basic/cs-lesson-003");
    await expect(heading("Что запомнить")).toBeVisible();
    await expect(heading("Задания")).toBeVisible();
    await expect(nextButton).toHaveCount(0);
    await page.getByRole("button", {name: "Показывать по шагам"}).click();
    await expect(position).toContainText(/Глава 1 из \d+/);
});

test("a constant answer fails with other data and a changed data line is explained", async ({
                                                                                                page,
                                                                                            }) => {
    const dataLine = "int energy = 95;";
    await page.route("**/api/v1/exercises/cs-ex-012", async (route) => {
        const response = await route.fetch();
        const exercise = await response.json();
        exercise.tests.push({
            id: "low",
            replace: [{from: dataLine, to: "int energy = 10;"}],
            expectedStdout: "ECO\n",
        });
        await route.fulfill({response, json: exercise});
    });
    await page.goto("/practice/cs-ex-012");
    const checkButton = page.getByRole("button", {name: /Проверить/});
    await expect(checkButton).toBeEnabled({timeout: 360_000});
    await expect(page.locator(".task-copy")).toContainText(dataLine);

    const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
    const check = async (source: string) => {
        await page.locator(".monaco-editor .view-lines").click();
        await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
        await page.keyboard.insertText(source);
        await checkButton.click();
    };
    const output = page.locator("#practice-output");

    await check(dataLine + ' Console.WriteLine("BOOST");');
    await expect(output.locator(".result-state")).toHaveText("ЕСТЬ РАСХОЖДЕНИЯ");
    await expect(output.locator(".case-result")).toContainText("int energy = 10;");
    await expect(output.locator(".case-kind")).toHaveText("Дополнительный тест: другие данные");
    await expect(page.locator(".exercise-card")).toContainText("1/5");

    await check('int energy = 96; Console.WriteLine("BOOST");');
    await expect(output.locator(".result-state")).toHaveText("ВЕРНИ ИСХОДНЫЕ ДАННЫЕ");
    await expect(output).toContainText(dataLine);
    await expect(page.locator(".exercise-card")).toContainText("Попыток: 1");

    await check(dataLine + ' Console.WriteLine(energy < 20 ? "ECO" : energy < 80 ? "NORMAL" : "BOOST");');
    await expect(output.locator(".task-passed")).toBeVisible();
    await expect(page.locator(".exercise-card")).toContainText("5/5");

    await check(dataLine + ' Console.WriteLine("ECO");');
    await expect(output.locator(".case-kind")).toHaveText("Основной тест: твой код как есть");
    await expect(output).toContainText("Дополнительные тесты не запускались");
});

// The runner is downloaded only after the learner starts working with code.
async function loadRunner(page: Page) {
    await page.locator(".monaco-editor .view-lines").click();
    await expect(page.locator(".runtime-status.online")).toBeVisible({timeout: 360_000});
}

async function runInPlayground(page: Page, source: string) {
    await page.locator(".monaco-editor .view-lines").click();
    const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
    await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
    await page.keyboard.insertText(source);
    const runButton = page.getByRole("button", {name: /Запустить/});
    await expect(runButton).toBeEnabled({timeout: 360_000});
    await runButton.click();
}

test("runner works again after endless recursion", async ({page}) => {
    await page.goto("/playground");
    const output = page.locator("#practice-output");
    await runInPlayground(page, "void Again() { Again(); } Again();");
    await expect(output).toContainText("Программа остановила среду C#");
    await runInPlayground(page, 'Console.WriteLine("alive 1");');
    await expect(output.locator(".stdout")).toHaveText("alive 1");
});

test("runner works again after endless output", async ({page}) => {
    await page.goto("/playground");
    const output = page.locator("#practice-output");
    await runInPlayground(page, "while (true) { Console.WriteLine(1); }");
    await expect(output).toContainText("Программа вывела слишком много текста");
    await runInPlayground(page, 'Console.WriteLine("alive 2");');
    await expect(output.locator(".stdout")).toHaveText("alive 2");
});

test("stopped and timed out checks do not complete the exercise", async ({
                                                                             browserName,
                                                                             page,
                                                                         }) => {
    await page.goto("/practice/cs-ex-001");
    const checkButton = page.getByRole("button", {name: /Проверить/});
    const state = page.locator("#practice-output .result-state");
    const saved = () =>
        page.evaluate(async () => {
            const database = await new Promise<IDBDatabase>((resolve, reject) => {
                const opening = indexedDB.open("rdlearn-progress");
                opening.onsuccess = () => resolve(opening.result);
                opening.onerror = () => reject(opening.error);
            });
            const read = (store: string) =>
                new Promise<Record<string, unknown>[]>((resolve, reject) => {
                    const reading = database.transaction(store).objectStore(store).getAll();
                    reading.onsuccess = () => resolve(reading.result);
                    reading.onerror = () => reject(reading.error);
                });
            const result = {
                attempts: (await read("exerciseAttempts")).map(({status}) => status),
                completed: (await read("exerciseProgress")).filter(
                    ({completedAt}) => completedAt,
                ).length,
                events: (await read("achievementEvents")).filter(
                    ({type}) => type === "exercise-completed",
                ).length,
            };
            database.close();
            return result;
        });
    await loadRunner(page);
    const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
    await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
    await page.keyboard.insertText('Console.WriteLine("READY"); while (true) { }');

    await checkButton.click();
    await page.getByRole("button", {name: /Остановить/}).click();
    await expect(state).toHaveText("ОСТАНОВЛЕНО");
    expect(await saved()).toEqual({attempts: [], completed: 0, events: 0});
    await expect(checkButton).toBeEnabled({timeout: 360_000});

    // The timeout takes 30 real seconds and does not depend on the browser.
    if (browserName !== "chromium") return;
    await checkButton.click();
    await expect(state).toHaveText("ТАЙМ-АУТ", {timeout: 45_000});
    await expect.poll(saved).toEqual({attempts: ["timeout"], completed: 0, events: 0});
    await expect(checkButton).toBeEnabled({timeout: 360_000});
});

test("a runner with another protocol version is reported instead of loading forever", async ({
                                                                                                 page,
                                                                                             }) => {
    await page.route("http://127.0.0.1:5174/", (route) =>
        route.fulfill({
            contentType: "text/html",
            body: `<script>onmessage = () => parent.postMessage({ channel: "rdlearn-runner-v1", type: "ready" }, "*")</script>`,
        }),
    );
    await page.goto("/practice/cs-ex-001");
    await page.locator(".monaco-editor .view-lines").click();
    await expect(page.getByText("Не удалось загрузить среду C#.")).toBeVisible({
        timeout: 30_000,
    });
    await expect(page.getByRole("button", {name: /Проверить/})).toBeDisabled();
});

test("runner connects even when the iframe load event is lost", async ({
                                                                           page,
                                                                       }) => {
    await page.addInitScript(() => {
        // Load events of elements reach the document, but never the window.
        document.addEventListener(
            "load",
            (event) => {
                if (event.target instanceof HTMLIFrameElement) event.stopImmediatePropagation();
            },
            {capture: true},
        );
    });
    await page.goto("/practice/cs-ex-001");
    await loadRunner(page);
});

test("guests are offered to sign in, may refuse, and never download Firebase", async ({
                                                                                          page,
                                                                                      }) => {
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));
    const panel = page.locator(".cloud-account-panel");

    await page.goto("/playground");
    await expect(page.getByRole("button", {name: "Войти", exact: true})).toBeVisible();
    await expect(panel).toBeHidden();

    await openHomeAfterIntroduction(page);
    await expect(page.getByRole("button", {name: "Войти", exact: true})).toBeVisible();
    await expect(panel).toBeHidden();

    // The first finished lesson is worth keeping.
    await finishLesson(page, "cs-lesson-001");
    await page.goto("/");
    await expect(
        panel.getByRole("button", {name: "Войти через Google"}),
    ).toBeVisible();
    await panel.getByRole("button", {name: "Закрыть"}).click();
    await expect(panel).toBeHidden();

    await page.goto("/learn");
    await expect(page.getByRole("heading", {name: "Все курсы"})).toBeVisible();
    await expect(panel).toBeHidden();
    await page.getByRole("button", {name: "Войти", exact: true}).click();
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();

    expect(requests.filter((url) => /firebase|googleapis|apis\.google/.test(url))).toEqual([]);
});

test("a character stays beside the learner and reacts to the code", async ({page}) => {
    await page.goto("/learn/csharp-basic/cs-lesson-001");
    const companion = page.locator(".companion");
    const line = companion.locator(".companion-text");
    await expect(companion).toHaveAttribute("data-speaker", "mira");
    const portrait = companion.locator("img");
    await expect(portrait).toBeVisible();
    await expect.poll(() => portrait.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

    const firstLine = await line.innerText();
    const nextStep = page.getByRole("button", {name: "Дальше", exact: true});
    // The line changes rarely: a whole short lesson passes with the same one.
    for (let step = 0; step < 5; step += 1) {
        await nextStep.click();
        await expect(line).toHaveText(firstLine);
    }
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(companion).toBeInViewport();

    await page.goto("/practice/cs-ex-005");
    await expect(companion).toHaveAttribute("data-speaker", "kai");
    const checkButton = page.getByRole("button", {name: /Проверить/});
    await expect(checkButton).toBeEnabled({timeout: 360_000});
    await checkButton.click();
    await expect(page.locator(".result-state")).toHaveText("ОШИБКА КОМПИЛЯЦИИ");
    await expect(line).toHaveText("Сборка не прошла. Город в безопасности.");

    await page.setViewportSize({width: 390, height: 844});
    await expect(companion).toBeInViewport();
    await companion.getByRole("button", {name: "Послушать"}).click();
    await expect(companion.getByRole("button", {name: "Свернуть"})).toBeVisible();

    await page.goto("/settings");
    await page.getByRole("checkbox", {name: "Показывать сюжет и героев"}).uncheck();
    await page.goto("/practice/cs-ex-001");
    await expect(page.getByRole("heading", {name: "Сигнал"})).toBeVisible();
    await expect(companion).toHaveCount(0);
});

test("learned blocks open after their lesson and are inserted as one undo step", async ({page}) => {
    await page.goto("/practice/cs-ex-002");
    const blocks = page.getByRole("group", {name: "Мои блоки"});
    await expect(page.locator(".monaco-editor .view-lines")).toBeVisible();
    await expect(blocks).toHaveCount(0);

    // Lessons 1 and 8 are finished, lesson 6 is only half done.
    await page.evaluate(async () => {
        type Lesson = { id: string; exercises: { id: string; revision: number }[] };
        const course: { modules: { lessons: Lesson[] }[] } = await (await fetch("/api/v1/courses/csharp-basic")).json();
        const completedExercises = course.modules.flatMap((module) => module.lessons).flatMap((lesson) =>
            ["cs-lesson-001", "cs-lesson-008"].includes(lesson.id)
                ? lesson.exercises
                : lesson.id === "cs-lesson-006" ? lesson.exercises.slice(0, 1) : [],
        );
        const database = await new Promise<IDBDatabase>((resolve, reject) => {
            const opening = indexedDB.open("rdlearn-progress");
            opening.onsuccess = () => resolve(opening.result);
            opening.onerror = () => reject(opening.error);
        });
        const writing = database.transaction("exerciseProgress", "readwrite");
        for (const {id, revision} of completedExercises) {
            writing.objectStore("exerciseProgress").put({
                exerciseId: id,
                contentRevision: revision,
                attempts: 1,
                solutionViewed: false,
                completedAt: 1,
                completedRevision: revision,
                completionSource: "checked",
            });
        }
        await new Promise((resolve, reject) => {
            writing.oncomplete = resolve;
            writing.onerror = () => reject(writing.error);
        });
        database.close();
    });
    // A direct link to an exercise of the unfinished lesson must not reveal its block.
    await page.goto("/practice/cs-ex-012");
    await expect(blocks.getByRole("button")).toHaveText(["Вывод", "for"]);

    await page.goto("/playground");
    await expect(blocks.getByRole("button")).toHaveText(["Вывод", "for"]);
    const lines = () =>
        page.locator(".monaco-editor .view-line").evaluateAll((elements) =>
            elements
                .map((element) => ({
                    top: Number.parseFloat((element as HTMLElement).style.top),
                    text: (element.textContent ?? "").replaceAll("\u00a0", " "),
                }))
                .sort((left, right) => left.top - right.top)
                .map(({text}) => text),
        );
    const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
    await page.locator(".monaco-editor .view-lines").click();
    await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
    await page.keyboard.insertText("int total = 0;");

    await blocks.getByRole("button", {name: "for"}).click();
    await expect
        .poll(lines)
        .toEqual([
            "int total = 0;",
            "for (int i = 0; i < 5; i++)",
            "{",
            "    // действие",
            "}",
        ]);
    // The first place is selected and repeated; Tab goes through the others.
    await page.keyboard.insertText("n");
    await page.keyboard.press("Tab");
    await page.keyboard.insertText("1");
    await page.keyboard.press("Tab");
    await page.keyboard.insertText("3");
    await page.keyboard.press("Tab");
    await page.keyboard.insertText("total += n;");
    const filled = ["int total = 0;", "for (int n = 1; n < 3; n++)", "{", "    total += n;", "}"];
    await expect.poll(lines).toEqual(filled);
    await page.keyboard.press("Tab");

    await blocks.getByRole("button", {name: "Вывод"}).click();
    await expect.poll(lines).toEqual([...filled, 'Console.WriteLine("текст");']);
    await page.keyboard.press(isMac ? "Meta+Z" : "Control+Z");
    await expect.poll(lines).toEqual(filled);
    await blocks.getByRole("button", {name: "Вывод"}).click();
    await page.keyboard.insertText("total");
    await page.getByRole("button", {name: /Запустить/}).click({timeout: 360_000});
    await expect(page.locator(".stdout")).toHaveText("3", {timeout: 360_000});
});

test("a new visitor gets the introduction, then home shows one main button", async ({page}) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/start$/);
    await openHomeAfterIntroduction(page);
    for (const viewport of [{width: 360, height: 740}, {width: 1440, height: 900}]) {
        await page.setViewportSize(viewport);
        await page.goto("/");
        const action = page.locator("main .button-primary");
        await expect(action).toHaveText("Начать");
        await expect(action).toHaveCount(1);
        await expect(action).toBeInViewport({ratio: 1});
    }
    const path = page.getByRole("navigation", {name: "Основная навигация"}).getByRole("link", {name: "Мой курс"});
    await expect(path).toHaveAttribute("href", "/learn/csharp-basic");

    await page.locator("main .button-primary").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", {name: "Вывод в консоль: Console.WriteLine", exact: true})).toBeVisible();
    // The next-step card appears only after the lesson-open progress record is saved.
    await expect(page.locator("#next-step-title")).toBeAttached();
    await page.goto("/");
    await expect(page.locator("main .button-primary")).toHaveText("Продолжить");
});

test("introduction waits for the preloaded runner before enabling Run", async ({page}) => {
    let releaseRunner!: () => void;
    const runnerReleased = new Promise<void>((resolve) => {
        releaseRunner = resolve;
    });
    await page.route("http://127.0.0.1:5174/**", async (route) => {
        await runnerReleased;
        await route.continue();
    });
    try {
        await page.goto("/start");
        const next = page.getByRole("button", {name: "Дальше", exact: true});
        for (let screen = 0; screen < 3; screen++) await next.click();
        const run = page.locator(".lesson-example").getByRole("button", {name: /Запустить/});
        await expect(run).toBeDisabled();
        releaseRunner();
        await expect(run).toBeEnabled({timeout: 150_000});
        await run.click();
        await expect(page.locator(".lesson-example-output")).toHaveText("Привет, станция!", {timeout: 45_000});
    } finally {
        releaseRunner();
    }
});

test("introduction runs the first program by mouse and is not shown twice", async ({page}) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/start$/);
    await expect(page.getByRole("navigation")).toHaveCount(0);

    const next = page.getByRole("button", {name: "Дальше", exact: true});
    await next.click();
    await page.getByRole("radio", { name: "Python" }).check();
    await next.click();
    await page.getByLabel("20 минут").check();
    await page.getByRole("button", {name: "Назад"}).click();
    await expect(page.getByRole("radio", { name: "Python" })).toBeChecked();
    await next.click();
    await expect(page.getByLabel("20 минут")).toBeChecked();
    await next.click();

    const run = page.locator(".lesson-example").getByRole("button", {name: /Запустить/});
    const retryStartup = page.locator(".lesson-runner-loading button");
    // The introduction preloads C# while the learner answers the first screens.
    // A failed startup exposes a retry before the example can run.
    await expect.poll(async () => (await run.isEnabled()) || (await retryStartup.isVisible()), {timeout: 150_000}).toBe(true);
    if (await retryStartup.isVisible()) await retryStartup.click();
    await expect(run).toBeEnabled({timeout: 150_000});
    await run.click();
    await expect(page.locator(".lesson-example-output")).toHaveText("Привет, станция!", {timeout: 45_000});
    await expect(page.getByRole("button", {name: "Проверить первый модуль"})).toBeVisible();
    await page.getByRole("button", {name: "Перейти к уроку 1"}).click();
    await expect(page.getByRole("heading", {name: "Вывод в консоль: Console.WriteLine", exact: true})).toBeVisible();

    await page.goto("/settings");
    await page.getByRole("link", {name: "Открыть знакомство"}).click();
    await expect(page.getByRole("heading", {name: "Привет", exact: true})).toBeVisible();
});

test("introduction works by keyboard when C# cannot be loaded", async ({page}) => {
    await page.route("http://127.0.0.1:5174/**", (route) => route.abort());
    await page.goto("/start");

    const next = page.getByRole("button", {name: "Дальше", exact: true});
    for (let screen = 0; screen < 3; screen += 1) {
        await tabTo(page, next);
        await page.keyboard.press("Enter");
    }

    await expect(page.getByRole("button", {name: "Повторить загрузку"})).toBeVisible({timeout: 60_000});
    await tabTo(page, page.getByRole("button", {name: "Перейти к уроку 1"}));
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", {name: "Вывод в консоль: Console.WriteLine", exact: true})).toBeVisible();
});

test("a week away brings a welcome with the last lesson and no day count", async ({page}) => {
    await page.goto("/learn/csharp-basic/cs-lesson-004");
    await expect(page.getByRole("heading", {name: "Арифметические операторы", level: 1})).toBeVisible();
    // The page renders before IndexedDB records the visit. Finish that write before
    // navigating away or advancing the clock.
    await expect.poll(() => page.evaluate(() => new Promise<boolean>((resolve, reject) => {
        const open = indexedDB.open("rdlearn-progress");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
            const db = open.result;
            const read = db.transaction("lessonProgress").objectStore("lessonProgress").get("cs-lesson-004");
            read.onsuccess = () => {
                db.close();
                resolve(Boolean(read.result?.lastOpenedAt));
            };
            read.onerror = () => {
                db.close();
                reject(read.error);
            };
        };
    }))).toBe(true);
    await page.goto("/");
    await expect(page.locator("main .button-primary")).toBeVisible();
    await expect(page.getByRole("heading", {name: "С возвращением"})).toBeHidden();

    await page.clock.install({time: Date.now() + 8 * 24 * 60 * 60 * 1000});
    for (const story of ["true", "false"]) {
        await page.evaluate((value) => localStorage.setItem("rdlearn.story-mode", value), story);
        await page.goto("/");
        const welcome = page.getByRole("region", {name: "С возвращением"});
        await expect(welcome.getByRole("link", {name: "Арифметические операторы"})).toBeVisible();
        await expect(welcome.getByText("Из него:")).toBeVisible();
        await expect(welcome.getByText("Сэм:")).toHaveCount(story === "true" ? 1 : 0);
        await expect(welcome).not.toContainText("дней");
    }
    await page.setViewportSize({width: 360, height: 740});
    const quiz = page.locator(".lesson-quiz");
    await quiz.locator(".lesson-quiz-options button").first().click();
    await expect(quiz.getByText(/Верно|Не совсем/)).toBeVisible();
    // Compare the scrollable area with the layout viewport, which excludes scrollbars.
    await expect.poll(() => page.evaluate(() =>
        document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )).toBeLessThanOrEqual(0);
});

test("a review returns the next day, takes five questions at most and can be skipped", async ({page}) => {
    await openHomeAfterIntroduction(page);
    await expect(page.locator("main .button-primary")).toHaveText("Начать");
    await page.goto("/review");
    await expect(page.getByRole("heading", {name: "Сейчас вспоминать нечего"})).toBeVisible();

    // Six lessons finished today, as if their exercises were solved.
    await page.evaluate(async () => {
        const course = await (await fetch("/api/v1/courses/csharp-basic")).json();
        const lessons = course.modules.flatMap((module: { lessons: unknown[] }) => module.lessons).slice(0, 6);
        const database = await new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open("rdlearn-progress");
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        const transaction = database.transaction(["lessonProgress", "exerciseProgress"], "readwrite");
        const now = Date.now();
        for (const [index, lesson] of lessons.entries()) {
            transaction.objectStore("lessonProgress").put({
                lessonId: lesson.id, contentRevision: 1, lastOpenedAt: now + index, completedAt: now + index,
            });
            for (const {id, revision} of lesson.exercises) {
                transaction.objectStore("exerciseProgress").put({
                    exerciseId: id, contentRevision: revision, attempts: 1, solutionViewed: false,
                    completedAt: now, completedRevision: revision, completionSource: "checked",
                });
            }
        }
        await new Promise((resolve) => {
            transaction.oncomplete = resolve;
        });
        database.close();
    });

    const action = page.locator("main .button-primary");
    await page.goto("/");
    await expect(action).toHaveText("Продолжить");
    await expect(action).toHaveAttribute("href", /\/learn\//);

    const day = 24 * 60 * 60 * 1000;
    await page.clock.install({time: Date.now() + day});
    await page.setViewportSize({width: 360, height: 740});
    await page.goto("/");
    await expect(action).toHaveText("Вспомнить");
    await expect(action).toHaveCount(1);
    await expect(page.getByRole("link", {name: /^Пропустить и перейти дальше/})).toHaveAttribute("href", /\/learn\//);
    await page.screenshot({path: test.info().outputPath("review-home.png")});
    await action.click();

    await expect(page.getByText("Вопрос 1 из 5")).toBeVisible();
    await expect(action).toHaveCount(0);
    await page.getByRole("button", {name: "Пропустить вопрос"}).press("Enter");
    await expect(page.getByRole("group", {name: "Вопрос 2 из 5"})).toBeFocused();

    // Options of a question to choose from, or the field of a question about the output.
    const answer = page.locator(".lesson-quiz-options button, .lesson-predict textarea");
    for (let position = 2; position <= 5; position += 1) {
        await expect(page.getByText(`Вопрос ${position} из 5`)).toBeVisible();
        await answer.first().focus();
        if (await page.locator(".lesson-predict textarea").count()) {
            await page.keyboard.type("42");
            // Enter starts a new line when the output has several lines, so the answer goes by the button.
            await page.locator(".lesson-predict button").press("Enter");
        } else await page.keyboard.press("Enter");
        await expect(page.locator(".lesson-step-answer")).toBeVisible();
        await expect(page.locator(".review-actions a")).toHaveAttribute("href", /\/learn\/csharp-basic\//);
        if (position === 2) await page.screenshot({
            path: test.info().outputPath("review-question.png"),
            fullPage: true
        });
        await action.press("Enter");
    }
    await expect(page.getByRole("heading", {name: "На сегодня всё"})).toBeFocused();
    await expect(page.getByRole("link", {name: "Перейти к уроку"})).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await page.screenshot({path: test.info().outputPath("review-done.png"), fullPage: true});

    // One place of the daily five is left: the skipped question is still there.
    await page.goto("/review");
    await expect(page.getByText("Вопрос 1 из 1")).toBeVisible();
});

test("a long sitting offers a break only under a solved exercise", async ({page}) => {
    await page.goto("/practice/cs-ex-001");
    await page.evaluate(() =>
        sessionStorage.setItem(
            "rdlearn.sitting",
            JSON.stringify({activeMs: 31 * 60 * 1000, lastActiveAt: Date.now(), offered: false}),
        ),
    );
    const offer = page.getByRole("button", {name: "На сегодня хватит"});
    const editor = page.locator(".monaco-editor .view-lines");
    await expect(editor).toBeVisible({timeout: 360_000});
    await editor.click();
    const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
    await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
    await page.keyboard.insertText('Console.WriteLine("READY");');
    await expect(offer).toBeHidden();
    await page.getByRole("button", {name: /Проверить/}).click({timeout: 360_000});

    await expect(offer).toBeVisible({timeout: 360_000});
    await expect(page.getByRole("link", {name: "Дальше"})).toHaveAttribute("href", "/practice/cs-ex-002");
    await offer.click();
    await expect(page.getByText("До встречи!")).toBeVisible();
});

test("predict and order steps work from the keyboard and announce the result", async ({
                                                                                          page,
                                                                                      }) => {
    // No lesson has these blocks yet (CF-2359), so they are added to a real one.
    const blocks = [
        "```predict\nЧто выведет программа?\n---\nConsole.WriteLine(2 + 3);\n= 5\n> Числа складываются.\n```",
        "```order\nСобери программу.\n1. int a = 1;\n2. int b = a + 1;\n3. Console.WriteLine(b);\n> Переменную сначала создают.\n```",
    ].join("\n\n");
    await page.route("**/api/v1/lessons/csharp-basic/*", async (route) => {
        const response = await route.fetch();
        const lesson = await response.json();
        lesson.markdown = `# Шаги\n\n${blocks}\n`;
        await route.fulfill({response, json: lesson});
    });
    await page.setViewportSize({width: 360, height: 800});
    await page.goto("/learn/csharp-basic/variables");

    const predict = page.locator(".lesson-predict");
    const field = predict.getByLabel("Что выведет программа");
    await field.focus();
    await page.keyboard.type("23");
    await page.keyboard.press("Enter");
    await expect(predict.locator("[aria-live]")).toContainText("Вывод будет другим");
    await field.fill("5  ");
    await page.keyboard.press("Enter");
    await expect(predict.locator("[aria-live]")).toContainText(
        "Верно. Числа складываются.",
    );

    const order = page.locator(".lesson-order");
    const check = order.getByRole("button", {name: "Проверить порядок"});
    await check.focus();
    await page.keyboard.press("Enter");
    await expect(order.getByText(/Порядок пока другой/)).toBeVisible();

    const lines = ["int a = 1;", "int b = a + 1;", "Console.WriteLine(b);"];
    for (const [target, line] of lines.entries()) {
        const up = order.getByRole("button", {name: `Выше: ${line}`, exact: true});
        while ((await order.locator("li code").allTextContents()).indexOf(line) > target) {
            await up.focus();
            await page.keyboard.press("Enter");
            await expect(up).toBeFocused();
        }
    }
    await expect(order.locator("li code")).toHaveText(lines);
    await check.press("Enter");
    await expect(order.getByText(/Верно\. Переменную сначала создают/)).toBeVisible();
    expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
    await page.screenshot({
        path: test.info().outputPath("light-steps.png"),
        fullPage: true,
    });
});

test("pairs and talk steps work from the keyboard", async ({page}) => {
    // No lesson has these blocks yet (CF-2359), so they are added to a real one.
    const blocks = [
        "```pairs\nСоедини.\nтекст = \"A7\"\nчисло = 80\nприсваивание = int a = 1;\n> Кавычки делают текст.\n```",
        "```talk\nspeaker: ren\nЭкран погас. Что делаем?\n- Проверить код => Открываю.\n- Подождать => Жду.\n```",
    ].join("\n\n");
    await page.route("**/api/v1/lessons/csharp-basic/*", async (route) => {
        const response = await route.fetch();
        const lesson = await response.json();
        lesson.markdown = `# Шаги\n\n${blocks}\n`;
        await route.fulfill({response, json: lesson});
    });
    await page.setViewportSize({width: 360, height: 800});
    await page.goto("/learn/csharp-basic/variables");

    const pairs = page.locator(".lesson-pairs");
    const press = (name: string) =>
        pairs.getByRole("button", {name}).press("Enter");
    await press("текст");
    await press('"A7"');
    await expect(pairs.getByText("Пара 1")).toHaveCount(2);
    await press("текст");
    await expect(pairs.getByText("Пара 1")).toHaveCount(0);
    for (const [concept, example] of [
        ["текст", '"A7"'],
        ["число", "80"],
        ["присваивание", "int a = 1;"],
    ]) {
        await press(concept);
        await press(example);
    }
    await expect(pairs).toContainText("Верно. Кавычки делают текст.");

    const talk = page.locator(".lesson-talk");
    await expect(talk.locator(".lesson-talk-speaker")).toContainText("Рен");
    await talk.getByRole("button", {name: "Подождать"}).press("Enter");
    await expect(talk.locator("[aria-live]")).toHaveText("Жду.");
    expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
    await page.screenshot({
        path: test.info().outputPath("pairs-talk.png"),
        fullPage: true,
    });

    await page.evaluate(() =>
        localStorage.setItem("rdlearn.story-mode", "false"),
    );
    await page.reload();
    await expect(talk.getByRole("button", {name: "Подождать"})).toBeVisible();
    await expect(talk.locator(".lesson-talk-speaker")).toHaveCount(0);
});

test("fill and bug steps work from the keyboard and keep the code as written", async ({
                                                                                          page,
                                                                                      }) => {
    // No lesson has these blocks yet (CF-2359), so they are added to a real one.
    const blocks = [
        "```fill\nЧто вставить?\n---\nint a = 1;\nif (a  [[<|>]]  2)\n    Console.WriteLine(\"<b>\");\n> Один меньше двух.\n```",
        "```bug\nГде ошибка?\n---\nint[] a = { 1 };\n\n    Console.WriteLine(a[1]);   <-\n> Счёт начинается с нуля.\n```",
    ].join("\n\n");
    await page.route("**/api/v1/lessons/csharp-basic/*", async (route) => {
        const response = await route.fetch();
        const lesson = await response.json();
        lesson.markdown = `# Шаги\n\n${blocks}\n`;
        await route.fulfill({response, json: lesson});
    });
    await page.setViewportSize({width: 360, height: 800});
    await page.goto("/learn/csharp-basic/variables");

    const fill = page.locator(".lesson-fill");
    await fill.getByRole("button", {name: ">", exact: true}).press("Enter");
    await expect(fill.locator("[aria-live]")).toContainText("не получится");
    await fill.getByRole("button", {name: "<", exact: true}).press("Enter");
    await expect(fill.locator("[aria-live]")).toContainText(
        "Верно. Один меньше двух.",
    );
    expect(await fill.locator("pre code").textContent()).toBe(
        'int a = 1;\nif (a  <  2)\n    Console.WriteLine("<b>");',
    );

    const bug = page.locator(".lesson-bug");
    // The empty line keeps its number but is nothing to choose.
    await expect(bug.getByRole("button")).toHaveCount(2);
    await bug.getByRole("button", {name: /^1 /}).press("Enter");
    await expect(bug.locator("[aria-live]")).toContainText("в другой строке");
    await bug.getByRole("button", {name: /^3 /}).press("Enter");
    await expect(bug.locator("[aria-live]")).toContainText(
        "Верно. Счёт начинается с нуля.",
    );
    expect(await bug.locator("code").nth(1).textContent()).toBe(
        "    Console.WriteLine(a[1]);",
    );
    expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
    await page.screenshot({
        path: test.info().outputPath("fill-bug.png"),
        fullPage: true,
    });
});

test("practice keeps one main action, help in one place and rare actions in a menu", async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto("/practice/cs-ex-002");
    const checkButton = page.getByRole("button", {name: /Проверить/});
    await expect(page.getByRole("button", {name: /Запустить/})).toHaveCount(0);
    await expect(page.locator(".exercise-card .byte-dragon")).toBeVisible();
    await expect(page.locator(".task-purpose")).toContainText("Зачем это");
    await expect(page.locator("main .button-primary")).toHaveCount(1);
    await expect(page.locator("#practice-output")).toContainText("Здесь появится ответ на твой код");

    // The help holds hints only: a ready solution is not offered.
    const help = page.getByRole("region", {name: "Если нужна помощь"});
    await expect(help.getByRole("button")).toHaveText(["Подсказка (1 из 3)"]);
    await expect(checkButton).toBeEnabled({timeout: 360_000});
    await checkButton.focus();
    await page.keyboard.press("Tab");
    const more = page.getByRole("button", {name: "Ещё", exact: true});
    await expect(more).toBeFocused();
    const reset = page.getByRole("button", {name: "Вернуть начальный код"});
    await expect(reset).toBeHidden();
    await page.keyboard.press("Enter");
    await expect(reset).toBeVisible();
    await page.getByRole("button", {name: "В закладки"}).click();
    await expect(page.getByRole("button", {name: "Убрать из закладок"})).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(reset).toBeHidden();
    await expect(more).toBeFocused();

    // On a phone the result opens by itself and the code stays.
    await page.setViewportSize({width: 360, height: 800});
    const output = page.locator("#practice-output");
    const code = 'Console.WriteLine("ONLINE"); Console.WriteLine("SYSTEM OK");';
    await page.getByRole("button", {name: "Код", exact: true}).click();
    await page.locator(".monaco-editor .view-lines").click();
    const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
    await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
    await page.keyboard.press("Backspace");
    await page.keyboard.insertText(code);
    await checkButton.click({timeout: 360_000});
    await expect(output.locator(".task-passed")).toBeVisible({timeout: 360_000});
    await expect(output).toBeFocused();
    await expect(page.locator(".editor-panel")).toBeHidden();

    // The result, the explanation and the next step follow each other.
    await page.keyboard.press("Tab");
    await expect(output.getByText("Разбор")).toBeFocused();
    const nextLink = output.locator("a.button-primary");
    await expect(nextLink).toBeVisible();
    // WebKit skips links on Tab by default.
    if (!isMac) {
        await page.keyboard.press("Tab");
        await expect(nextLink).toBeFocused();
    }

    await page.getByRole("button", {name: "Код", exact: true}).click();
    await expect(page.locator(".monaco-editor .view-lines")).toContainText("SYSTEM");
});

test("the course map shows the place, the way ahead and works without the story", async ({
                                                                                             page,
                                                                                         }) => {
    await page.setViewportSize({width: 360, height: 780});
    await page.goto("/learn/csharp-basic");
    const map = page.getByRole("region", {name: "Карта курса"});
    const current = map.locator('[data-state="now"]');
    await expect(current).toHaveCount(1);
    await expect(current.getByText("Сейчас", {exact: true})).toBeVisible();
    await expect(current.getByText("Терминал", {exact: true})).toBeVisible();
    await expect(current.getByText("Ты здесь", {exact: true})).toBeVisible();
    await expect(
        current.getByRole("link", {name: "Вывод в консоль: Console.WriteLine", exact: true}),
    ).toHaveAttribute("aria-current", "step");
    await expect(map.locator("details[open]")).toHaveCount(1);

    const second = map.locator("summary").nth(1);
    await expect(second).toContainText("Впереди");
    await second.focus();
    await page.keyboard.press("Enter");
    await expect(map.locator("details[open]")).toHaveCount(2);

    // Modules without published lessons do not offer lesson links.
    await expect(map.locator('[data-state="soon"] a')).toHaveCount(0);
    expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);

    await page.evaluate(() =>
        localStorage.setItem("rdlearn.story-mode", "false"),
    );
    await page.reload();
    await expect(current.getByText("Ты здесь", {exact: true})).toBeVisible();
    await expect(map.getByText("Терминал")).toHaveCount(0);
    await expect(map.locator(".district-art")).toHaveCount(0);

    await current.getByRole("link", {name: "Вывод в консоль: Console.WriteLine"}).click();
    await expect(page.getByText(/Тема 1\.1 · Основы C# · около (\d+ минут|\d+ ч)/)).toBeVisible();
});

test("the story line of a lesson is said once, when the lesson is completed", async ({page}) => {
    const solve = async (id: string, source: string) => {
        await page.goto("/practice/" + id);
        const checkButton = page.getByRole("button", {name: /Проверить/});
        await expect(checkButton).toBeEnabled({timeout: 360_000});
        const editor = page.locator(".monaco-editor .view-lines");
        await editor.click();
        const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
        await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
        await page.keyboard.insertText(source);
        await expect(editor).toHaveText(source);
        await checkButton.click();
        await expect(page.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
    };
    const line = page.locator(".story-after");

    await solve("cs-ex-001", 'Console.WriteLine("READY");');
    await expect(line).toHaveCount(0);
    const second = 'Console.WriteLine("ONLINE"); Console.WriteLine("SYSTEM OK");';
    await solve("cs-ex-002", second);
    await expect(line).toContainText("Есть ответ!");
    await solve("cs-ex-002", second);
    await expect(page.getByText("Попыток: 2")).toBeVisible();
    await expect(line).toHaveCount(0);
});

test("after three failed checks the hero stays and a hint is offered", async ({page}) => {
    await page.goto("/practice/cs-ex-002");
    const check = page.getByRole("button", {name: /Проверить/});
    const offer = page.getByRole("button", {name: "Помоги разобраться"});
    await expect(check).toBeEnabled({timeout: 360_000});
    for (let attempt = 0; attempt < 3; attempt += 1) {
        await expect(offer).toHaveCount(0);
        await check.click();
        await expect(page.locator(".result-state")).toHaveText("ОШИБКА КОМПИЛЯЦИИ", {timeout: 360_000});
        await expect(check).toBeEnabled();
    }
    await offer.click();
    for (const name of ["Посмотреть место ошибки", "Перейти к следующей подсказке", "Открыть следующую подсказку"]) {
        await page.getByRole("button", {name}).click();
    }
    await expect(page.getByRole("button", {name: "Подсказка (2 из 3)"})).toBeVisible();
});