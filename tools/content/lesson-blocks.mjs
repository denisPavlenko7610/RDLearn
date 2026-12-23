// Fenced blocks with a special meaning in lesson Markdown. See Docs/13_CONTENT_FORMAT.md.
import { parseQuiz } from '../../apps/web/src/learning/quiz.ts';

const fencePattern = /^```([^\n]*)\n([\s\S]*?)^```[ \t]*$/gm;

export function readBlocks(markdown) {
  return [...markdown.replace(/\r\n/g, '\n').matchAll(fencePattern)].map(([, info, source]) => {
    const [language, ...flags] = info.trim().split(/\s+/);
    return { language, flags, source };
  });
}

/** Returns runnable C# examples: mode is run, broken (must not compile), crash (throws at run time) or endless (never exits). */
export function readExamples(markdown) {
  const blocks = readBlocks(markdown);
  return blocks.flatMap((block, index) => {
    if (block.language !== 'csharp' || !block.flags.includes('run')) return [];
    const following = blocks[index + 1];
    return {
      source: block.source,
      mode: ['broken', 'crash', 'endless'].find((flag) => block.flags.includes(flag)) ?? 'run',
      expected: following?.flags.includes('output') ? following.source : undefined,
    };
  });
}

const serviceHeadings = /^## (?:Цель|Перед началом|Ограничения проверки|Практика.*|Начальный код)$/m;

/** Checks the lesson standard; reviewed lessons must also be interactive and have a story. */
export function findLessonProblems(markdown, status) {
  const text = markdown.replace(/\r\n/g, '\n');
  const problems = [];
  const serviceHeading = text.match(serviceHeadings)?.[0];
  if (serviceHeading) problems.push(`has a service section "${serviceHeading}"; tasks live in exercise JSON`);
  if (/\]\(\.\.?\//.test(text)) problems.push('has a relative link that does not work on the site');

  const quizzes = readBlocks(text).filter((block) => block.language === 'quiz');
  if (quizzes.some((quiz) => !parseQuiz(quiz.source))) {
    problems.push('has a quiz without a question, explanation or exactly one correct answer');
  }
  const examples = readExamples(text);
  if (examples.some((example) => example.mode === 'run' && example.expected === undefined)) {
    problems.push('has a runnable example without a following "text output" block');
  }
  if (status === 'review' || status === 'published') {
    if (!/^## Архив Горизонта$/m.test(text)) problems.push('needs a "## Архив Горизонта" section');
    if (examples.length === 0) problems.push('needs at least one runnable example');
    if (quizzes.length === 0) problems.push('needs at least one quiz');
  }
  return problems;
}
