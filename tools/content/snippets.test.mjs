import assert from "node:assert/strict";
import { test } from "node:test";
import { snippet } from "@codemirror/autocomplete";
import { EditorState } from "@codemirror/state";
import { toEditorTemplate } from "../../apps/web/src/practice/editor/snippets.ts";
import {
  expandSnippet,
  findSnippetProblems,
  readSnippets,
  snippetProgram,
} from "./snippets.ts";

const snippets = readSnippets(
  new URL("../../content/courses/csharp/basic/", import.meta.url),
);

/** What the editor of the site puts into an empty file. */
function insert(code) {
  let state = EditorState.create();
  const editor = { state, dispatch: (transaction) => void (state = transaction.state) };
  snippet(toEditorTemplate(code))(editor, null, 0, 0);
  return state.doc.toString();
}

test("the editor inserts exactly the text that the content tools compile", () => {
  assert.ok(snippets.length > 0);
  for (const { id, code } of snippets) {
    assert.equal(expandSnippet(code), insert(code), id);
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
