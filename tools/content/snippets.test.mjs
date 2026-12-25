import assert from "node:assert/strict";
import { test } from "node:test";
import { SnippetParser } from "../../node_modules/monaco-editor/esm/vs/editor/contrib/snippet/browser/snippetParser.js";
import {
  expandSnippet,
  findSnippetProblems,
  readSnippets,
  snippetProgram,
} from "./snippets.ts";

const snippets = readSnippets(
  new URL("../../content/courses/csharp/basic/", import.meta.url),
);

test("Monaco inserts exactly the text that the content tools compile", () => {
  assert.ok(snippets.length > 0);
  for (const { id, code } of snippets) {
    assert.equal(expandSnippet(code), new SnippetParser().parse(code).toString(), id);
  }
});

test("a program puts the untouched block into its surroundings", () => {
  assert.equal(
    snippetProgram({ code: 'Console.WriteLine($"${1:a}: {${2:b}}");', check: "int b = 1;\n{{block}}" }),
    'int b = 1;\nConsole.WriteLine($"a: {b}");\n',
  );
  assert.equal(
    snippetProgram({ code: "for (int ${1:i} = 0; $1 < ${2:5}; $1++) { }" }),
    "for (int i = 0; i < 5; i++) { }\n",
  );
});

test("mistakes in a block are reported", () => {
  const problems = (code, check) => findSnippetProblems({ code, check }).join("; ");
  assert.equal(problems("int ${1:a} = ${2:0};"), "");
  assert.match(problems("int a = 0;"), /at least one place/);
  assert.match(problems("int ${2:a} = ${1:0};"), /reading order/);
  assert.match(problems("int ${1:a} = $2;"), /no default text/);
  assert.match(problems("int ${1:a} = $name;"), /unsupported placeholder/);
  assert.match(problems("int ${1:a} = ${2|1,2|};"), /unsupported placeholder/);
  assert.match(problems("\tint ${1:a};"), /tabs/);
  assert.match(problems("int ${1:a};\n"), /whitespace/);
  assert.match(problems("int ${1:a};", "int b;"), /exactly once/);
});
