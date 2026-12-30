// Runs every runnable lesson example with .NET and compares it with the output shown in the lesson.
// Predicted outputs must be true too. Learned code blocks (snippets.json) only have to compile and finish.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { webImports } from '../../apps/runner/src/workers/aspnet-imports.ts';
import { aspnetCourseDirectories, csharpCourseDirectories, dotnetLanguages } from './courses.ts';
import { runDotnetPrograms } from './dotnet-programs.mjs';
import { readBlocks, readExamples } from './lesson-blocks.mjs';
import { readSnippets, snippetProgram } from './snippets.ts';
import { parsePredict } from '../../apps/web/src/learning/lessons/activities/light-steps.ts';

const courseRoot = path.join(process.cwd(), 'content', 'courses', 'csharp', 'basic');
const compileOnlyModes = ['broken', 'endless'];

function hasPassed({ mode, expected }, { compiled, code, stdout, stderr }) {
  if (mode === 'broken') return !compiled;
  if (mode === 'crash') return compiled && code !== 0 && stderr.includes('Unhandled exception');
  return code === 0 && (mode === 'endless' || mode === 'snippet' || stdout === expected);
}

const examples = [];
for (const directory of [...csharpCourseDirectories, ...aspnetCourseDirectories]) {
  const root = path.join(process.cwd(), 'content', 'courses', directory);
  for (const lesson of (await readdir(root)).filter((name) => name.includes('-lesson-')).sort()) {
    const markdown = await readFile(path.join(root, lesson, 'lesson.md'), 'utf8');
    readExamples(markdown).filter(({ language }) => dotnetLanguages.includes(language)).forEach((example, index) => examples.push({ ...example, name: `${lesson}-${index + 1}` }));
    for (const { flags, source } of readBlocks(markdown).filter(({ language }) => language === 'predict')) {
      const predict = parsePredict(source);
      if (predict) examples.push({ name: `${lesson} ${flags[0]}`, mode: 'predict', source: predict.code, expected: `${predict.answer}\n` });
    }
  }
}
const snippets = readSnippets(pathToFileURL(`${courseRoot}${path.sep}`));
for (const snippet of snippets) examples.push({ name: snippet.id, mode: 'snippet', source: snippetProgram(snippet) });

const results = await runDotnetPrograms(examples.map(({ mode, source, requests }) => ({
  source: `${requests === undefined ? 'using System;' : webImports}\n${source}`,
  requests,
  compileOnly: compileOnlyModes.includes(mode),
})));
let passed = 0;
examples.forEach((example, index) => {
  const result = results[index];
  if (hasPassed(example, result)) {
    passed += 1;
    console.log(`PASS ${example.name} (${example.mode})`);
    return;
  }
  console.error(`FAIL ${example.name} (${example.mode})`);
  console.error(`expected: ${JSON.stringify(example.expected)}\nactual: ${JSON.stringify(result.stdout)}\n${result.stderr}`);
});
console.log(`Lesson examples and code blocks: ${passed}/${examples.length} passed, ${snippets.length} of them blocks.`);
if (examples.length === 0 || passed !== examples.length) process.exitCode = 1;
