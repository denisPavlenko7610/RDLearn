import {expect, test} from "@playwright/test";
import {replaceSource} from "./monaco-helper";

test("an algorithm is taught in the chosen language, and the choice stays for its exercises", async ({page}) => {
    await page.goto("/learn/algorithms/big-o-counting");
    const choice = page.getByRole("group", {name: "Язык кода"});
    await expect(choice.getByRole("radio")).toHaveCount(5);
    await expect(choice.getByRole("radio", {name: "C#"})).toBeChecked();
    await choice.getByRole("radio", {name: "Python", exact: true}).check();
    await page.getByRole("button", {name: "Показать урок целиком"}).click();
    const example = page.locator(".lesson-example").first();
    await expect(example).toContainText("for n in [10, 100, 1000]");
    await expect(page.locator(".lesson-article")).not.toContainText("Console.WriteLine");
    await example.getByRole("button", {name: /Запустить/}).click();
    await expect(example.locator(".lesson-example-output")).toContainText("n=10: один цикл 10, все пары 45");

    await page.goto("/practice/alg-ex-003");
    await expect(choice.getByRole("radio", {name: "Python"})).toBeChecked();
    await expect(page.locator(".monaco-editor .view-lines")).toContainText("closest = float");
    await replaceSource(page, "print('5 6')");

    // Every language keeps its own code.
    await choice.getByRole("radio", {name: "JavaScript", exact: true}).check();
    await expect(page.locator(".monaco-editor .view-lines")).toContainText("Infinity");
    await choice.getByRole("radio", {name: "Python", exact: true}).check();
    await expect(page.locator(".monaco-editor .view-lines")).toContainText("print('5 6')");
});
