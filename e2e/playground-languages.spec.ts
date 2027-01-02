import { expect, test, type Page } from "@playwright/test";

// Avoid recording the animated editor on every action in WebKit.
test.use({ reducedMotion: "reduce", trace: { mode: "retain-on-failure", screenshots: false, snapshots: false } });

type Editor = {
  state: { doc: { length: number } };
  dispatch(change: {
    changes: { from: number; to: number; insert: string };
  }): void;
};

async function setSourceWithoutFocusing(page: Page, source: string) {
  await page.evaluate((insert) => {
    const editor = (window as unknown as { codeEditor?: Editor }).codeEditor;
    if (!editor) throw new Error("The code editor is not found");
    editor.dispatch({
      changes: { from: 0, to: editor.state.doc.length, insert },
    });
  }, source);
}

test("the playground switches languages with separate starters and saved drafts", async ({
  page,
}) => {
  await page.goto("/playground");
  const choice = page.getByRole("group", { name: "Язык кода" });

  await expect(choice.getByRole("radio")).toHaveCount(4);
  await expect(
    choice.getByRole("radio", { name: "C#", exact: true }),
  ).toBeChecked();
  await expect(
    page.getByRole("heading", { name: "Песочница C#", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".cm-content")).toContainText(
    'string name = "RDLearn";',
  );
  await expect(page.locator(".runner-frame")).toHaveCount(0);

  await setSourceWithoutFocusing(page, 'Console.WriteLine("C# draft");');
  await expect(page.locator(".unsaved-dot")).toHaveClass(/saved/);
  await choice.getByRole("radio", { name: "Python", exact: true }).check();
  await expect(
    page.getByRole("heading", { name: "Песочница Python", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".cm-content")).toContainText(
    'print(f"Hello, {name}!")',
  );

  await setSourceWithoutFocusing(page, 'print("Python draft")');
  await expect(page.locator(".unsaved-dot")).toHaveClass(/saved/);
  await choice.getByRole("radio", { name: "Lua", exact: true }).check();
  await expect(page.locator(".cm-content")).toContainText(
    'print("Hello, " .. name .. "!")',
  );
  await setSourceWithoutFocusing(page, 'print("Lua draft")');
  await expect(page.locator(".unsaved-dot")).toHaveClass(/saved/);
  await choice.getByRole("radio", { name: "Luau", exact: true }).check();
  await expect(page.locator(".cm-content")).toContainText(
    'print("Hello, " .. name .. "!")',
  );
  await setSourceWithoutFocusing(page, 'print("Luau draft")');
  await expect(page.locator(".unsaved-dot")).toHaveClass(/saved/);
  await choice.getByRole("radio", { name: "Lua", exact: true }).check();
  await expect(page.locator(".cm-content")).toContainText('print("Lua draft")');
  await choice.getByRole("radio", { name: "Luau", exact: true }).check();
  await expect(page.locator(".cm-content")).toContainText(
    'print("Luau draft")',
  );
  await choice.getByRole("radio", { name: "Python", exact: true }).check();
  await expect(page.locator(".cm-content")).toContainText(
    'print("Python draft")',
  );
  await choice.getByRole("radio", { name: "C#", exact: true }).check();
  await expect(page.locator(".cm-content")).toContainText(
    'Console.WriteLine("C# draft");',
  );
  await choice.getByRole("radio", { name: "Python", exact: true }).check();

  await page.reload();
  const restoredChoice = page.getByRole("group", { name: "Язык кода" });
  await expect(
    restoredChoice.getByRole("radio", { name: "Python", exact: true }),
  ).toBeChecked();
  await expect(page.locator(".cm-content")).toContainText(
    'print("Python draft")',
  );
});
