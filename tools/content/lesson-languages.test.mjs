import assert from "node:assert/strict";
import {mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import test from "node:test";
import {applyToLesson, findLanguageProblems, readLessonLanguages} from "./lesson-languages.ts";

const markdown = `Метод \`Add\` добавляет.

\`\`\`csharp example
Console.WriteLine(1);
\`\`\`

\`\`\`output
1
\`\`\`
`;

function read(t, text) {
    const folder = mkdtempSync(join(tmpdir(), "rdlearn-languages-"));
    t.after(() => rmSync(folder, {recursive: true}));
    writeFileSync(join(folder, "python.txt"), text);
    return readLessonLanguages(pathToFileURL(folder + "/"));
}

test("a version replaces the code and the named fragments of the text", (t) => {
    const parts = read(t, "=== example 1\nprint(1)\n=== text Метод `Add`\nМетод `append`\n").get("python");
    const result = applyToLesson(markdown, "csharp", "python", parts);
    assert.match(result, /```python example\nprint\(1\)\n```/);
    assert.match(result, /Метод `append` добавляет/);
    assert.doesNotMatch(result, /Console/);
});

test("a version without an example or with an unknown part is reported", (t) => {
    const missing = read(t, "=== text Метод `Add`\nМетод `append`\n");
    const extra = read(t, "=== example 1\nprint(1)\n=== example 2\nprint(2)\n");
    for (const languages of [missing, extra]) {
        assert.notEqual(findLanguageProblems(markdown, "csharp", "python", languages.get("python"), []).length, 0);
    }
});
