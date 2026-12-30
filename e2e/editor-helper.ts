import { expect, type Page } from "@playwright/test";

type Editor = {
    state: {doc: {length: number; toString(): string}};
    dispatch(change: {changes: {from: number; to: number; insert: string}}): void;
};

/** Writes the whole code at once: typing long programs by keys is slow. */
export async function replaceSource(page: Page, source: string) {
    await expect(page.locator(".cm-content")).toBeVisible();
    await page.locator(".cm-content").click();
    await page.evaluate((insert) => {
        const editor = (window as unknown as {codeEditor?: Editor}).codeEditor;
        if (!editor) throw new Error("The code editor is not found");
        editor.dispatch({changes: {from: 0, to: editor.state.doc.length, insert}});
    }, source);
}

export const readSource = (page: Page) =>
    page.evaluate(() => (window as unknown as {codeEditor?: Editor}).codeEditor?.state.doc.toString());

/** The editor asks for the platform; the user agent of WebKit names a Mac on every system. */
export const isMacEditor = (page: Page) => page.evaluate(() => navigator.platform.startsWith("Mac"));

export async function selectSource(page: Page) {
    await page.keyboard.press((await isMacEditor(page)) ? "Meta+A" : "Control+A");
}
