// Runs every runnable lesson example with .NET and compares it with the output shown in the lesson.
// Learned code blocks (snippets.json) only have to compile and finish.
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { csharpCourseDirectories } from './courses.ts';
import { readExamples } from './lesson-blocks.mjs';
import { readSnippets, snippetProgram } from './snippets.ts';

const courseRoot = path.join(process.cwd(), 'content', 'courses', 'csharp', 'basic');
const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), 'rdlearn-lessons-'));
const project =
  '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net10.0</TargetFramework><InvariantGlobalization>true</InvariantGlobalization><WarningLevel>0</WarningLevel><ImplicitUsings>disable</ImplicitUsings></PropertyGroup></Project>';

function dotnet(command, projectFile) {
  return new Promise((resolve) => {
    const args = command === 'run' ? ['run', '--no-launch-profile', '--project', projectFile] : ['build', projectFile];
    const child = spawn('dotnet', [...args, '--verbosity', 'quiet'], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr += chunk; });
    child.on('error', (error) => resolve({ code: -1, stdout, stderr: error.message }));
    child.on('close', (code) => resolve({ code, stdout: stdout.replace(/\r\n/g, '\n'), stderr }));
  });
}

async function verify({ name, mode, source, expected }) {
  const directory = path.join(temporaryRoot, name);
  const projectFile = path.join(directory, 'Example.csproj');
  await mkdir(directory);
  await writeFile(projectFile, project);
  await writeFile(path.join(directory, 'Program.cs'), `using System;\n${source}`);
  const result = await dotnet(mode === 'run' || mode === 'crash' || mode === 'snippet' ? 'run' : 'build', projectFile);
  const compileError = /error CS\d+/.test(result.stdout);
  const passed =
    mode === 'broken'
      ? result.code !== 0 && compileError
      : mode === 'crash'
      ? result.code !== 0 && !compileError && result.stderr.includes('Unhandled exception')
      : result.code === 0 && (mode === 'endless' || mode === 'snippet' || result.stdout === expected);
  console[passed ? 'log' : 'error'](`${passed ? 'PASS' : 'FAIL'} ${name} (${mode})`);
  if (!passed) console.error(`expected: ${JSON.stringify(expected)}\nactual: ${JSON.stringify(result.stdout)}\n${result.stderr}`);
  return passed;
}

try {
  const examples = [];
  for (const directory of csharpCourseDirectories) {
    const root = path.join(process.cwd(), 'content', 'courses', directory);
    for (const lesson of (await readdir(root)).filter((name) => name.includes('-lesson-')).sort()) {
      const markdown = await readFile(path.join(root, lesson, 'lesson.md'), 'utf8');
      readExamples(markdown).forEach((example, index) => examples.push({ ...example, name: `${lesson}-${index + 1}` }));
    }
  }
  const snippets = readSnippets(pathToFileURL(`${courseRoot}${path.sep}`));
  for (const snippet of snippets) examples.push({ name: snippet.id, mode: 'snippet', source: snippetProgram(snippet) });
  let passed = 0;
  const batchSize = Math.max(4, Math.floor(os.availableParallelism() / 2));
  for (let offset = 0; offset < examples.length; offset += batchSize) {
    passed += (await Promise.all(examples.slice(offset, offset + batchSize).map(verify))).filter(Boolean).length;
  }
  console.log(`Lesson examples and code blocks: ${passed}/${examples.length} passed, ${snippets.length} of them blocks.`);
  if (examples.length === 0 || passed !== examples.length) process.exitCode = 1;
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}
