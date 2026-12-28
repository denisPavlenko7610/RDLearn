import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const courses = path.resolve("content/courses");

/** The author's solution. The site does not publish it, so tests read the source file. */
export function readSolution(exerciseId: string): string {
  const file = readdirSync(courses, { recursive: true, encoding: "utf8" }).find(
    (name) => path.basename(name) === `${exerciseId}.json`,
  );
  if (!file) throw new Error(`Exercise ${exerciseId} is not found.`);
  return JSON.parse(readFileSync(path.join(courses, file), "utf8")).solution;
}
