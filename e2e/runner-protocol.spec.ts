import {expect, test, type Page} from "@playwright/test";
import {isRunnerMessage} from "../packages/runner-protocol/protocol.ts";

async function replaceSource(page: Page, source: string) {
    await expect(page.locator(".monaco-editor .view-lines")).toBeVisible();
    await page.locator(".monaco-editor .view-lines").click();
    await page.waitForFunction(() => Boolean((window as unknown as {monaco?: typeof import("monaco-editor")}).monaco?.editor.getEditors().length));
    await page.evaluate((value) => {
        const monaco = (window as unknown as {monaco: typeof import("monaco-editor")}).monaco;
        const editor = monaco.editor.getEditors()[0];
        if (!editor) throw new Error("Monaco editor not found");
        editor.setValue(value);
    }, source);
}

const exercises = [
    {
        language: "C#",
        id: "cs-ex-001",
        lesson: "csharp-basic/cs-lesson-003",
        solution: 'Console.WriteLine("READY");',
        output: "READY",
        loop: "while (true) { }",
    },
    {
        language: "Python",
        id: "py-ex-001",
        lesson: "python-basics/py-lesson-001",
        solution: 'shift = 3\nprint("Станция: Горизонт")\nprint("Смена:", shift)',
        output: "Смена: 3",
        loop: "while True:\n    pass",
    },
];

for (const {language, id, lesson, solution, output, loop} of exercises) {
    test(`${language} runner handles Run, Check and Stop across the iframe`, async ({page}) => {
        const replies: string[] = [];
        await page.exposeFunction("recordRunnerReply", (value: unknown) => {
            if (isRunnerMessage(value)) replies.push(value.type);
        });
        await page.addInitScript(() => {
            Object.assign(window, {MonacoEnvironment: {globalAPI: true}});
            window.addEventListener("message", ({origin, source, data}) => {
                const frame = document.querySelector<HTMLIFrameElement>('iframe[src^="http://127.0.0.1:5174"]');
                if (origin === "http://127.0.0.1:5174" && source === frame?.contentWindow) {
                    void (window as Window & {
                        recordRunnerReply: (value: unknown) => Promise<void>
                    }).recordRunnerReply(data);
                }
            });
        });

        await page.goto(`/learn/${lesson}`);
        const next = page.getByRole("button", {name: "Дальше", exact: true});
        const example = page.locator(".lesson-example:visible").first();
        await expect(next.or(example).first()).toBeVisible();
        while (!(await example.isVisible()) && (await next.isVisible())) await next.click();
        await example.getByRole("button", {name: "Изменить"}).click();
        await example.getByRole("textbox").fill(solution);
        await example.getByRole("button", {name: /Запустить/}).click();
        await expect(example.locator(".lesson-example-output")).toContainText(output);

        await page.goto(`/practice/${id}`);
        const check = page.getByRole("button", {name: /Проверить/});
        const state = page.locator("#practice-output .result-state");
        const stdout = page.locator("#practice-output .stdout");

        await replaceSource(page, solution);
        await expect(page.locator(".runtime-status.online")).toBeVisible();
        await check.click();
        await expect(state).toHaveText("ПРОВЕРКА ПРОЙДЕНА");

        await replaceSource(page, `${solution}\n${loop}`);
        await check.click();
        await page.getByRole("button", {name: /Остановить/}).click();
        await expect(state).toHaveText("ОСТАНОВЛЕНО");
        await expect.poll(() => replies.includes("cancelled")).toBe(true);
        await expect(page.locator(".runtime-status.online")).toBeVisible();

        await replaceSource(page, solution);
        await check.click();
        await expect(state).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
        await expect(stdout).toContainText(output);
    });
}
