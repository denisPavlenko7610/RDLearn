// The same lesson for another language: `python.txt` beside lesson.md holds only what differs. See Docs/13_CONTENT_FORMAT.md.
import {existsSync, readFileSync} from "node:fs";
import type {RunnerLanguage} from "../../packages/runner-protocol/languages.ts";

/** In the order of the picker. */
export const lessonLanguages = ["csharp", "python", "javascript", "typescript", "cpp"] as const satisfies RunnerLanguage[];
export type LessonLanguage = (typeof lessonLanguages)[number];

/** Parts by their headers, such as `example 1`, `alg-q-063` or `alg-ex-011 solution`. */
type Parts = Map<string, string>;

interface ExerciseTest {
    id: string;
    replace?: {from: string; to: string}[];
    expectedStdout?: string;
}

export interface VariedExercise {
    id: string;
    language: string;
    statement: string;
    purpose?: string;
    starterCode: string;
    solution: string;
    tests: ExerciseTest[];
    hints: string[];
    explanation?: string;
}

const fence = /^```([^\n]*)\n([\s\S]*?)^```[ \t]*$/gm;
/** Steps with code of the lesson language; a quiz is usually about an idea. */
const codeSteps = ["predict", "order", "fill", "bug"];
/** Blocks that name classes and methods of the examples. */
const namingBlocks = ["ask", "diagram", "pairs", "quiz", "walk", "work"];
const exercisePart = /^(\S+-ex-\d+) /;

export function readParts(source: string): Parts {
    const parts: Parts = new Map();
    for (const part of source.replace(/\r\n/g, "\n").split(/^=== /m).slice(1)) {
        const end = part.indexOf("\n");
        parts.set(part.slice(0, end).trim(), part.slice(end + 1).replace(/^\n+|\n+$/g, "") + "\n");
    }
    return parts;
}

/** The languages of a lesson besides its own one. */
export function readLessonLanguages(lessonRoot: URL): Map<LessonLanguage, Parts> {
    return new Map(
        lessonLanguages.flatMap((language) => {
            const file = new URL(`${language}.txt`, lessonRoot);
            return existsSync(file) ? [[language, readParts(readFileSync(file, "utf8"))] as const] : [];
        }),
    );
}

/** The comparison turns over: the chosen language teaches, the former one is compared. */
function turnComparison(source: string, from: string, to: string): string {
    const [code, ...versions] = source.split(/^=== /m);
    let own = "";
    let note = "";
    const rest = versions.flatMap((version) => {
        const [header, ...lines] = version.trimEnd().split("\n");
        const subjects = header.trim().split(/\s+/);
        if (!subjects.includes(to)) return [version];
        const noteStart = lines.findIndex((line) => line.startsWith(">"));
        own = lines.slice(0, noteStart).join("\n");
        note = lines.slice(noteStart).join("\n");
        const others = subjects.filter((subject) => subject !== to);
        return others.length ? [`${others.join(" ")}\n${lines.join("\n")}\n`] : [];
    });
    return `${own}\n=== ${from}\n${code.trim()}\n${note}\n${rest.map((version) => `=== ${version}`).join("")}`;
}

/** A step without an ID is known by its number among such steps of its kind: `order 1`. */
function stepNamer() {
    const counts = new Map<string, number>();
    return (name: string, id: string | undefined) => {
        if (id) return id;
        counts.set(name, (counts.get(name) ?? 0) + 1);
        return `${name} ${counts.get(name)}`;
    };
}

/** Names of the examples follow the habits of the language: `rename` lists them as `IDiscount Discount`. */
function readRenames(parts: Parts, used: Set<string>): (text: string) => string {
    const list = parts.get("rename");
    if (!list) return (text) => text;
    used.add("rename");
    const names = new Map(list.trim().split("\n").map((line) => line.split(" ") as [string, string]));
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${[...names.keys()].join("|")})(?![\\p{L}\\p{N}_])`, "gu");
    return (text) => text.replace(pattern, (name) => names.get(name) ?? name);
}

function renameInCode(text: string, rename: (text: string) => string): string {
    return text.replace(/`[^`\n]+`/g, rename);
}

/** Collects the parts that found their place, so an unused one is reported as a mistake. */
export function applyToLesson(markdown: string, from: string, to: string, parts: Parts, used = new Set<string>()): string {
    const take = (name: string) => {
        if (parts.has(name)) used.add(name);
        return parts.get(name);
    };
    let examples = 0;
    const stepName = stepNamer();
    let result = markdown.replace(/\r\n/g, "\n").replace(fence, (block, info: string, source: string) => {
        const [name, id, ...flags] = info.trim().split(/\s+/);
        if (name === from) {
            examples += 1;
            const code = take(`example ${examples}`);
            const mode = take(`mode ${examples}`)?.trim();
            // The same mistake may stop one language and pass silently in another, and then there is something to print.
            const output = mode === "run" && flags.length > 0 ? take(`output ${examples}`) : undefined;
            if (mode) flags.splice(0, flags.length, ...(mode === "run" ? [] : [mode]));
            if (!code) return block;
            const example = `\`\`\`${[to, id, ...flags].filter(Boolean).join(" ")}\n${code}\`\`\``;
            return output ? `${example}\n\n\`\`\`text output\n${output}\`\`\`` : example;
        }
        if (id === "output") {
            const output = take(`output ${examples}`);
            return output ? `\`\`\`${info}\n${output}\`\`\`` : block;
        }
        if (name === "compare" && id === from) return `\`\`\`compare ${to}\n${turnComparison(source, from, to)}\`\`\``;
        const step = codeSteps.includes(name) || id ? take(stepName(name, id)) : undefined;
        return step ? `\`\`\`${info}\n${step}\`\`\`` : block;
    });
    for (const [name, text] of parts) {
        if (!name.startsWith("text ")) continue;
        const old = name.slice("text ".length);
        if (!result.includes(old)) continue;
        used.add(name);
        result = result.replace(old, () => text.trimEnd());
    }
    const rename = readRenames(parts, used);
    return result
        .split(/(^```[^\n]*\n[\s\S]*?^```[ \t]*$)/m)
        .map((piece, index) => {
            if (index % 2 === 0) return renameInCode(piece, rename);
            const [name, id] = piece.slice(3, piece.indexOf("\n")).trim().split(/\s+/);
            return namingBlocks.includes(name) && !parts.has(id) ? rename(piece) : piece;
        })
        .join("");
}

export function applyToExercise<T extends VariedExercise>(exercise: T, to: LessonLanguage, parts: Parts, used = new Set<string>()): T {
    const take = (name: string) => {
        const key = `${exercise.id} ${name}`;
        if (parts.has(key)) used.add(key);
        return parts.get(key);
    };
    const replacements = (take("data")?.trimEnd().split("\n") ?? []).map((line) => {
        const [from, to] = line.split(" ==> ");
        return {from, to};
    });
    const rename = readRenames(parts, used);
    return {
        ...exercise,
        language: to,
        statement: take("statement")?.trimEnd() ?? renameInCode(exercise.statement, rename),
        starterCode: take("starter") ?? exercise.starterCode,
        solution: take("solution") ?? exercise.solution,
        hints: exercise.hints.map((hint, index) => take(`hint ${index + 1}`)?.trimEnd() ?? renameInCode(hint, rename)),
        explanation: take("explanation")?.trimEnd() ?? (exercise.explanation && renameInCode(exercise.explanation, rename)),
        tests: exercise.tests.map((test) => ({
            ...test,
            ...(test.replace && {replace: test.replace.map((replacement) => replacements.shift() ?? replacement)}),
            expectedStdout: take(`output ${test.id}`) ?? test.expectedStdout,
        })),
    };
}

/** Everything with code must have a version: a lesson in two languages at once confuses. */
export function findLanguageProblems(markdown: string, from: string, to: LessonLanguage, parts: Parts, exercises: VariedExercise[]): string[] {
    const problems: string[] = [];
    let examples = 0;
    const stepName = stepNamer();
    for (const [, info] of markdown.replace(/\r\n/g, "\n").matchAll(fence)) {
        const [name, id] = info.trim().split(/\s+/);
        if (name === from) {
            examples += 1;
            if (!parts.has(`example ${examples}`)) problems.push(`has no "example ${examples}"`);
        } else if (codeSteps.includes(name)) {
            const step = stepName(name, id);
            if (!parts.has(step)) problems.push(`has no "${step}"`);
        }
    }
    const used = new Set<string>();
    applyToLesson(markdown, from, to, parts, used);
    for (const exercise of exercises) {
        for (const name of ["starter", "solution"]) {
            if (!parts.has(`${exercise.id} ${name}`)) problems.push(`has no "${exercise.id} ${name}"`);
        }
        applyToExercise(exercise, to, parts, used);
    }
    for (const name of parts.keys()) {
        if (!used.has(name)) problems.push(exercisePart.test(name) ? `has an unknown part "${name}"` : `has "${name}" that is not in the lesson`);
    }
    return problems;
}
