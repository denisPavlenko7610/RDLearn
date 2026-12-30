import { readFileSync } from "node:fs";

export interface AuthoredSnippet {
  id: string;
  title: string;
  lessonId: string;
  code: string;
  /** A program around the block, with what the block expects from the learner. */
  check?: string;
}

const field = /\$\{(\d+):([^{}$]*)\}|\$(\d+)/g;
const blockMarker = "{{block}}";

export function readSnippets(courseRoot: URL): AuthoredSnippet[] {
  return JSON.parse(readFileSync(new URL("snippets.json", courseRoot), "utf8"))
    .snippets;
}

/** The text the learner gets before filling anything in. */
export function expandSnippet(code: string): string {
  const defaults = new Map<string, string>();
  for (const [, number, text] of code.matchAll(field)) {
    if (number) defaults.set(number, text);
  }
  return code.replace(
    field,
    (_match, number?: string, text?: string, repeated?: string) =>
      (number ? text : defaults.get(repeated ?? "")) ?? "",
  );
}

/** A complete program with the untouched block. */
export function snippetProgram({
  code,
  check = blockMarker,
}: Pick<AuthoredSnippet, "code" | "check">): string {
  return `${check.replace(blockMarker, () => expandSnippet(code))}\n`;
}

/** Problems the JSON schema cannot see. The syntax is a small part of the snippets of VS Code. */
export function findSnippetProblems({
  code,
  check,
}: Pick<AuthoredSnippet, "code" | "check">): string[] {
  const problems: string[] = [];
  const numbers: number[] = [];
  const repeated: number[] = [];
  for (const [, number, , repeatedNumber] of code.matchAll(field)) {
    if (number) numbers.push(Number(number));
    else repeated.push(Number(repeatedNumber));
  }
  if (numbers.length === 0) {
    problems.push("needs at least one place to fill, such as ${1:text}");
  }
  if (numbers.some((number, index) => number !== index + 1)) {
    problems.push("must number its places 1, 2, 3 in reading order");
  }
  if (repeated.some((number) => !numbers.includes(number))) {
    problems.push("repeats a place that has no default text");
  }
  if (/\$[\w{]/.test(code.replace(field, ""))) {
    problems.push("contains an unsupported placeholder");
  }
  if (/[\t\r\\]/.test(code)) {
    problems.push("must not contain tabs, carriage returns or backslashes");
  }
  if (code.trim() !== code) {
    problems.push("must not start or end with whitespace");
  }
  if (check !== undefined && check.split(blockMarker).length !== 2) {
    problems.push(`check must contain ${blockMarker} exactly once`);
  }
  return problems;
}
