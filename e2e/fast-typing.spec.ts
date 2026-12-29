import {expect, test} from "@playwright/test";

// With a trace, which snapshots the page around every key press, WebKit needed up to four minutes here.
test.use({trace: "off"});

test("fast typing keeps every character in order", async ({page}) => {
    await page.goto("/playground");
    const editor = page.locator(".monaco-editor .view-lines");
    await expect(page.locator("#runner-stdin")).toBeEnabled();
    await editor.click();
    const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
    await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
    await page.keyboard.insertText("// ");
    // Without a pause between keys React returns older text while newer keys arrive.
    const text = "abcdefghijklmnopqrstuvwxyz0123456789".repeat(2);
    await Promise.all(
        [...text].map(async (character, index) => {
            await new Promise((resolve) => setTimeout(resolve, index * 12));
            await page.keyboard.press(character);
        }),
    );
    await expect(page.locator(".editor-footer")).toContainText(String(text.length + 3), {
        timeout: 10_000,
    });
    await expect(editor).toContainText(text, {timeout: 10_000});
});
