import {visualKinds} from "../../apps/web/src/learning/visual/kinds.ts";

const wordsPerMinute = 150;
const exampleMinutes = 1;
/** A question or another step without typing. */
const stepMinutes = 0.5;
/** Think, answer aloud and compare. */
const askMinutes = 2;
const exerciseMinutes: Record<string, number> = { easy: 4, medium: 7, hard: 12 };

const fencedBlock = /^```([^\n]*)\n[\s\S]*?^```[ \t]*$/gm;
const stepNames = ["quiz", "predict", "order", "fill", "bug", "pairs", "talk", "work", ...visualKinds];

/** Time for a lesson with its required exercises, rounded up to five minutes. */
export function estimateLessonMinutes(
  markdown: string,
  exercises: readonly { difficulty?: unknown; optional?: boolean }[],
): number {
  const text = markdown.replace(/\r\n/g, "\n");
  const blocks = [...text.matchAll(fencedBlock)].map(([, info]) =>
    info.trim().split(/\s+/),
  );
  const words =
    text.replace(fencedBlock, "").match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  const examples = blocks.filter((info) => info.includes("run")).length;
  const steps = blocks.filter(([name]) => stepNames.includes(name)).length;
  const asks = blocks.filter(([name]) => name === "ask").length;
  const practice = exercises
    .filter(({ optional }) => !optional)
    .reduce((sum, { difficulty }) => sum + exerciseMinutes[String(difficulty)], 0);
  const total =
    words / wordsPerMinute +
    examples * exampleMinutes +
    steps * stepMinutes +
    asks * askMinutes +
    practice;
  return Math.ceil(total / 5) * 5;
}
