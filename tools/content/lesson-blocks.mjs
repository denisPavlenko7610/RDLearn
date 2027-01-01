// Fenced blocks with a special meaning in lesson Markdown. See Docs/13_CONTENT_FORMAT.md.
import { parseBug, parseFill, parseOrder, parsePairs, parsePredict, parseTalk } from '../../apps/web/src/learning/lessons/activities/light-steps.ts';
import { parseAsk } from '../../apps/web/src/learning/lessons/activities/ask.ts';
import { findMissingVersions, parseCompare } from '../../apps/web/src/learning/lessons/activities/compare.ts';
import { splitRequests } from '../../apps/web/src/learning/lessons/activities/requests.ts';
import { parseWork } from '../../apps/web/src/learning/lessons/activities/work.ts';
import { readQuestionBlocks } from '../../apps/web/src/learning/lessons/activities/question-blocks.ts';
import {isLivePageKind} from '../../packages/live-page/kinds.ts';
import { isRunnerLanguage, isServerLanguage } from '../../packages/runner-protocol/languages.ts';
import { parseDiagram } from '../../apps/web/src/learning/visual/diagram.ts';
import { parseMotion } from '../../apps/web/src/learning/visual/motions.ts';
import { parsePlane } from '../../apps/web/src/learning/visual/planes.ts';
import { parseJoin, parseQuery } from '../../apps/web/src/learning/visual/tables.ts';
import { parseLag } from '../../apps/web/src/learning/visual/lag.ts';
import { parseCapacity } from '../../apps/web/src/learning/visual/capacity.ts';
import { parsePrompt } from '../../apps/web/src/learning/visual/prompt.ts';
import { parseWalk } from '../../apps/web/src/learning/visual/walk.ts';
import { findTerminalMistake } from '../../apps/web/src/learning/visual/terminal.ts';
import { parseSteps } from '../../apps/web/src/learning/visual/registry.ts';
import { parseQuiz } from '../../apps/web/src/learning/lessons/activities/quiz.ts';

const fencePattern = /^```([^\n]*)\n([\s\S]*?)^```[ \t]*$/gm;

export function readBlocks(markdown) {
  return [...markdown.replace(/\r\n/g, '\n').matchAll(fencePattern)].map(([, info, source]) => {
    const [language, ...flags] = info.trim().split(/\s+/);
    return { language, flags, source };
  });
}

function serverExample(source) {
  const { code, requests } = splitRequests(source);
  return { source: `${code}\n`, requests };
}

/** Returns runnable examples: mode is run, broken (must not compile), crash (throws at run time) or endless (never exits). */
export function readExamples(markdown) {
  const blocks = readBlocks(markdown);
  return blocks.flatMap((block, index) => {
    if (!isRunnerLanguage(block.language) || !block.flags.includes('run')) return [];
    const following = blocks[index + 1];
    return {
      language: block.language,
      ...(isServerLanguage(block.language) ? serverExample(block.source) : { source: block.source }),
      mode: ['broken', 'crash', 'endless'].find((flag) => block.flags.includes(flag)) ?? 'run',
      expected: following?.flags.includes('output') ? following.source : undefined,
    };
  });
}

/** A program may answer with a picture alone. */
const isChart = ({ language, source }) => language === 'pandas' && source.includes('plt.show()');

const serviceHeadings = /^## (?:Цель|Перед началом|Ограничения проверки|Практика.*|Начальный код)$/m;

export function findCompareProblems(blocks) {
  const problems = [];
  for (const block of blocks.filter(({ language }) => language === 'compare')) {
    const comparison = parseCompare(block.flags[0], block.source);
    if (!comparison) {
      problems.push('has a compare block without a known language or framework, code or "=== language" parts with code and a ">" note');
    } else if (findMissingVersions(comparison).length > 0) {
      problems.push(`has a compare block without ${findMissingVersions(comparison).join(', ')}`);
    }
  }
  return problems;
}

/**
 * Checks the lesson standard; reviewed lessons must also be interactive and have a story.
 * Courses practised in a local editor or in the terminal simulator have no code that the runner can execute.
 */
export function findLessonProblems(markdown, status, { runnable = true } = {}) {
  const text = markdown.replace(/\r\n/g, '\n');
  const problems = [];
  const serviceHeading = text.match(serviceHeadings)?.[0];
  if (serviceHeading) problems.push(`has a service section "${serviceHeading}"; tasks live in exercise JSON`);
  if (/\]\(\.\.?\//.test(text)) problems.push('has a relative link that does not work on the site');

  const quizzes = readBlocks(text).filter((block) => block.language === 'quiz');
  if (quizzes.some((quiz) => !parseQuiz(quiz.source))) {
    problems.push('has a quiz without a question, explanation or exactly one correct answer');
  }
  const blocks = readBlocks(text);
  if (blocks.some((block) => block.language === 'predict' && !parsePredict(block.source))) {
    problems.push('has a predict step without a question, "---", code, "= output" or explanation');
  }
  if (blocks.some((block) => block.language === 'order' && !parseOrder(block.source))) {
    problems.push('has an order step without a question, lines numbered from 1 or explanation');
  }
  if (blocks.some((block) => block.language === 'fill' && !parseFill(block.source))) {
    problems.push('has a fill step without a question, "---", code with one [[right|wrong]] blank or explanation');
  }
  if (blocks.some((block) => block.language === 'bug' && !parseBug(block.source))) {
    problems.push('has a bug step without a question, "---", code with one line marked "<-" or explanation');
  }
  if (blocks.some((block) => block.language === 'pairs' && !parsePairs(block.source))) {
    problems.push('has a pairs step without a question, 3-5 different "concept = example" lines or explanation');
  }
  if (blocks.some((block) => block.language === 'talk' && !parseTalk(block.source))) {
    problems.push('has a talk step without a known speaker, a line or two "- answer => reaction" options');
  }
  for (const { flags } of blocks.filter((block) => block.language === 'steps' && !parseSteps(block.flags[0] ?? '', block.source))) {
    problems.push(`has a steps block with an unknown algorithm or data that does not fit it: ${flags[0]}`);
  }
  for (const { flags } of blocks.filter((block) => block.language === 'physics' && !parseMotion(block.flags[0] ?? '', block.source))) {
    problems.push(`has a physics block with an unknown experiment, slider or value, or without a ">" caption: ${flags[0]}`);
  }
  for (const { flags } of blocks.filter((block) => block.language === 'plane' && !parsePlane(block.flags[0] ?? '', block.source))) {
    problems.push(`has a plane block with an unknown picture, point or value, or without a ">" caption: ${flags[0]}`);
  }
  if (blocks.some((block) => block.language === 'diagram' && !parseDiagram(block.source))) {
    problems.push('has a diagram block without boxes, "---", known arrows, numbered steps or a ">" caption');
  }
  if (blocks.some((block) => block.language === 'join' && !parseJoin(block.source))) {
    problems.push('has a join block without "left.key = right.key", two tables after "---" or a ">" caption');
  }
  if (blocks.some((block) => block.language === 'prompt' && !parsePrompt(block.source))) {
    problems.push('has a prompt block without a task, "---", 2-6 lines "name | text | without | with" or a ">" caption');
  }
  if (blocks.some((block) => block.language === 'lag' && !parseLag(block.source))) {
    problems.push('has a lag block without a task, "rate", "speed", "limit", "parts 1..6", "workers 1..6" or a ">" caption, or its task cannot be solved');
  }
  if (blocks.some((block) => block.language === 'capacity' && !parseCapacity(block.source))) {
    problems.push('has a capacity block without a task, "load", "budget", lines "name | 1..5 | each | price | stops %" or a ">" caption, or its task cannot be solved');
  }
  if (blocks.some((block) => block.language === 'walk' && !parseWalk(block.source))) {
    problems.push('has a walk block without a text, "---" and pairs of a note and "> 1-3, 7", the lines it speaks of');
  }
  if (blocks.some((block) => block.language === 'query' && !parseQuery(block.source))) {
    problems.push('has a query block without a query and "=== line of the query" parts with columns, rows and a ">" note');
  }
  for (const { flags, source } of blocks.filter((block) => block.language === 'terminal')) {
    const mistake = findTerminalMistake(flags[0] ?? '', source);
    if (mistake) problems.push(`has a wrong terminal block: ${mistake}`);
  }
  if (blocks.some((block) => block.language === 'ask' && !parseAsk(block.source))) {
    problems.push('has an ask block without "level | speaker", a question, "---", an answer, two "+ " points or an answer after "=>"');
  }
  if (blocks.some((block) => block.language === 'work' && !parseWork(block.source))) {
    problems.push('has a work block without a title and text up to 600 characters, or with an empty "--- language" code');
  }
  problems.push(...findCompareProblems(blocks));
  if (readQuestionBlocks(text).some((block) => block.id === undefined)) {
    problems.push('has a quiz, predict, fill or ask block without a permanent ID such as "cs-q-001" after its name');
  }
  const examples = readExamples(text);
  if (examples.some((example) => example.mode === 'run' && example.expected === undefined && !isChart(example))) {
    problems.push('has a runnable example without a following "text output" block');
  }
  if (blocks.some((block) => block.language === 'aspnet' && block.flags.includes('run') && !splitRequests(block.source).requests && !block.flags.some((flag) => ['broken', 'crash', 'endless'].includes(flag)))) {
    problems.push('has an aspnet example without "---" and requests to the server');
  }
  if (status === 'review' || status === 'published') {
    if (!/^## Архив Горизонта$/m.test(text)) problems.push('needs a "## Архив Горизонта" section');
    const pages = blocks.some((block) => isLivePageKind(block.language) && block.flags.includes('run'));
    const commands = blocks.some((block) => block.language === 'terminal');
    if (runnable && examples.length === 0 && !pages && !commands) problems.push('needs at least one runnable example');
    if (quizzes.length === 0) problems.push('needs at least one quiz');
  }
  return problems;
}
