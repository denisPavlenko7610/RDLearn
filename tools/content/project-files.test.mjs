import assert from "node:assert/strict";
import {test} from "node:test";
import {assembleProject} from "./project-files.mjs";

const lesson = (id, ...blocks) => ({id, markdown: blocks.map(([head, body]) => `\`\`\`${head}\n${body}\n\`\`\``).join("\n\nText.\n\n")});

test("files and changes of the lessons grow into one project", () => {
    const {files, errors} = assembleProject([
        lesson("one", ["csharp file src/A.cs", "class A\n{\n    int x;\n}"], ["text file .gitignore", "bin/"]),
        lesson("two", ["csharp change src/A.cs", " {\n-    int x;\n+    long x;\n+    long y;\n }"]),
    ]);
    assert.deepEqual(errors, []);
    assert.equal(files.get("src/A.cs"), "class A\n{\n    long x;\n    long y;\n}\n");
    assert.equal(files.get(".gitignore"), "bin/\n");
});

test("a change that does not fit is named with its lesson", () => {
    const first = lesson("one", ["csharp file A.cs", "a\nb\na"]);
    const errorsOf = (...block) => assembleProject([first, lesson("two", block)]).errors;
    assert.match(errorsOf("csharp change A.cs", " c\n+d")[0], /^two: .* fits 0 places/);
    assert.match(errorsOf("csharp change A.cs", " a\n+d")[0], /fits 2 places/);
    assert.match(errorsOf("csharp change B.cs", " a")[0], /before it is created/);
    assert.match(errorsOf("csharp change A.cs", "b\n+d")[0], /does not start with/);
    assert.match(errorsOf("csharp file ../A.cs", "b")[0], /leaves the project/);
});
