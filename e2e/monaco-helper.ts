import { expect, type Page } from "@playwright/test";

export async function replaceSource(page: Page, source: string) {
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