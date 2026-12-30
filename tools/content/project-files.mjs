// Puts a portfolio project together from the files that its lessons show, lesson by lesson.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {dirname, join} from "node:path";

const block = /^```(\S+) (file|change) (\S+)\r?\n([\s\S]*?)^```$/gm;

/** Files and changes of one lesson in reading order. */
export function readProjectBlocks(markdown) {
    return [...markdown.matchAll(block)].map(([, language, kind, path, text]) => ({language, kind, path, text}));
}

function side(lines, dropped) {
    return lines.filter((line) => line[0] !== dropped).map((line) => line.slice(1)).join("\n");
}

/** Applies one block; the message says why it does not fit the project of the previous lessons. */
export function applyProjectBlock(files, {kind, path, text}) {
    if (path.startsWith("/") || path.split("/").includes("..")) return `${path} leaves the project`;
    if (kind === "file") {
        files.set(path, text);
        return undefined;
    }
    const source = files.get(path);
    if (source === undefined) return `${path} is changed before it is created`;
    const lines = text.replace(/\n$/, "").split("\n");
    if (lines.some((line) => line !== "" && !["+", "-", " "].includes(line[0])))
        return `a line of the change in ${path} does not start with "+", "-" or a space`;
    const [before, after] = [side(lines, "+"), side(lines, "-")];
    const parts = `\n${source}`.split(`\n${before}\n`);
    if (parts.length !== 2) return `the change in ${path} fits ${parts.length - 1} places instead of one`;
    files.set(path, parts.join(after === "" ? "\n" : `\n${after}\n`).slice(1));
    return undefined;
}

/** Returns the project after the given lessons and everything that did not fit. */
export function assembleProject(lessons) {
    const files = new Map();
    const errors = [];
    for (const {id, markdown} of lessons) {
        for (const item of readProjectBlocks(markdown)) {
            const error = applyProjectBlock(files, item);
            if (error) errors.push(`${id}: ${error}`);
        }
    }
    return {files, errors};
}

export function readCourseLessons(directory) {
    const course = JSON.parse(readFileSync(join(directory, "course.json"), "utf8"));
    return course.modules
        .flatMap((module) => module.lessonIds)
        .map((id) => ({id, markdown: readFileSync(join(directory, id, "lesson.md"), "utf8")}));
}

export function writeProject(files, directory) {
    for (const [path, text] of files) {
        const target = join(directory, path);
        if (existsSync(target) && readFileSync(target, "utf8") === text) continue;
        mkdirSync(dirname(target), {recursive: true});
        writeFileSync(target, text);
    }
}
