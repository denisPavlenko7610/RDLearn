import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import Ajv from 'ajv';

const repositoryRoot = process.cwd();
const articlesRoot = path.join(repositoryRoot, 'content', 'articles');
const temporaryRoot = await mkdtemp(path.join(repositoryRoot, 'tools', 'content', '.article-examples-'));
const schema = JSON.parse(await readFile(path.join(repositoryRoot, 'content', 'schemas', 'article.schema.json'), 'utf8'));
const validateArticle = new Ajv({ allErrors: true, strict: true }).compile(schema);
const articles = [];

async function collectArticles(directory) {
  for (const entry of await readdir(directory, {withFileTypes: true})) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await collectArticles(fullPath);
    } else if (entry.isFile() && entry.name === 'article.json') {
      articles.push({directory, manifest: JSON.parse(await readFile(fullPath, 'utf8'))});
    }
  }
}

function runDotnet(projectFile) {
  return new Promise((resolve) => {
    const child = spawn('dotnet', ['run', '--no-launch-profile', '--configuration', 'Release', '--verbosity', 'quiet', '--project', projectFile], {
      cwd: repositoryRoot,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr += chunk; });
    child.on('error', (error) => resolve({code: -1, stdout, stderr: `${stderr}${error.message}`}));
    child.on('close', (code) => resolve({code, stdout, stderr}));
  });
}

const normalizeNewlines = (value) => value.replace(/\r\n/g, '\n');

try {
  await collectArticles(articlesRoot);
  articles.sort((left, right) => String(left.manifest.id ?? '').localeCompare(String(right.manifest.id ?? ''), 'en'));
  if (articles.length === 0) throw new Error('No Article v1 manifests found.');

  let failed = 0;
  for (const {directory, manifest} of articles) {
    if (!validateArticle(manifest)) {
      console.error(`FAIL ${manifest.id ?? 'unknown article'}: invalid Article v1 manifest.`);
      for (const error of validateArticle.errors ?? []) {
        console.error(`${error.instancePath || '/'} ${error.message}`);
      }
      failed += 1;
      continue;
    }

    const articleDirectory = path.resolve(directory);
    const bodyPath = path.resolve(articleDirectory, manifest.body);
    if (!bodyPath.startsWith(`${articleDirectory}${path.sep}`)) {
      console.error(`FAIL ${manifest.id}: body path escapes its article directory.`);
      failed += 1;
      continue;
    }

    const body = await readFile(bodyPath, 'utf8');
    const examples = [...body.matchAll(/```csharp\r?\n([\s\S]*?)```/g)];
    const expectedMatch = body.match(/Ожидаемый вывод:\s*```text\r?\n([\s\S]*?)```/);
    if (examples.length !== 1 || !expectedMatch) {
      console.error(`FAIL ${manifest.id}: expected one C# example and one expected-output block.`);
      failed += 1;
      continue;
    }

    const projectDirectory = path.join(temporaryRoot, manifest.id);
    const projectFile = path.join(projectDirectory, `${manifest.id}.csproj`);
    await mkdir(projectDirectory, {recursive: true});
    await writeFile(projectFile, '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net10.0</TargetFramework><ImplicitUsings>disable</ImplicitUsings><Nullable>enable</Nullable></PropertyGroup></Project>', 'utf8');
    await writeFile(path.join(projectDirectory, 'Program.cs'), examples[0][1], 'utf8');

    const result = await runDotnet(projectFile);
    const expected = normalizeNewlines(expectedMatch[1]);
    const actual = normalizeNewlines(result.stdout);
    if (result.code === 0 && actual === expected) {
      console.log(`PASS ${manifest.id}`);
      continue;
    }

    console.error(`FAIL ${manifest.id}`);
    if (result.code !== 0) console.error(result.stderr || `dotnet exited with code ${result.code}`);
    else console.error(`stdout mismatch\nexpected: ${JSON.stringify(expected)}\nactual:   ${JSON.stringify(actual)}`);
    failed += 1;
  }

  console.log(`Article examples: ${articles.length - failed}/${articles.length} passed on .NET 10.`);
  if (failed > 0) process.exitCode = 1;
} finally {
  await rm(temporaryRoot, {recursive: true, force: true});
}