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

test("names of the examples follow the habits of the language", (t) => {
    const parts = read(t, "=== example 1\nprint(1)\n=== mode 1\ncrash\n=== rename\nAdd append\n").get("python");
    const result = applyToLesson(`${markdown}\n\`\`\`pairs\nAdd = в конец\n\`\`\`\n`, "csharp", "python", parts);
    assert.match(result, /Метод `append` добавляет/);
    assert.match(result, /\nappend = в конец/);
    assert.match(result, /```python example crash\n/);
});

test("a mistake that stops one language may only print a surprise in another", (t) => {
    const parts = read(t, "=== example 1\nprint(1)\n=== mode 1\nrun\n=== output 1\nсюрприз\n").get("python");
    const result = applyToLesson("```csharp run crash\nthrow new Exception();\n```\n", "csharp", "python", parts);
    assert.equal(result, "```python run\nprint(1)\n```\n\n```text output\nсюрприз\n```\n");
});

test("a version without an example or with an unknown part is reported", (t) => {
    const missing = read(t, "=== text Метод `Add`\nМетод `append`\n");
    const extra = read(t, "=== example 1\nprint(1)\n=== example 2\nprint(2)\n");
    for (const languages of [missing, extra]) {
        assert.notEqual(findLanguageProblems(markdown, "csharp", "python", languages.get("python"), []).length, 0);
    }
});
