import {readFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import Ajv from 'ajv';
import {runDotnetPrograms} from './dotnet-programs.mjs';

const repositoryRoot = process.cwd();
const articlesRoot = path.join(repositoryRoot, 'content', 'articles');
const schema = JSON.parse(await readFile(path.join(repositoryRoot, 'content', 'schemas', 'article.schema.json'), 'utf8'));
const validateArticle = new Ajv({allErrors: true, strict: true}).compile(schema);
const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--article' || !args[1].trim())) {
    throw new Error('Usage: npm run content:verify-articles -- --article <slug>');
}
const slug = args[1];
const articles = [];

async function collectArticles(directory) {
    for (const entry of await readdir(directory, {withFileTypes: true})) {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            await collectArticles(fullPath);
        } else if (entry.isFile() && entry.name === 'article.json') {
            const manifest = JSON.parse(await readFile(fullPath, 'utf8'));
            if (!slug || manifest.slug === slug) articles.push({directory, manifest});
        }
    }
}

const normalizeNewlines = (value) => value.replace(/\r\n/g, '\n');

await collectArticles(articlesRoot);
if (slug && !articles.length) throw new Error(`Unknown article slug: ${slug}`);
if (slug && articles.length > 1) throw new Error(`Duplicate article slug: ${slug}`);
articles.sort((left, right) => String(left.manifest.id ?? '').localeCompare(String(right.manifest.id ?? ''), 'en'));
if (articles.length === 0) throw new Error('No Article v1 manifests found.');

let failed = 0;
const programs = [];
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

    programs.push({
        id: manifest.id,
        source: examples[0][1],
        nullable: true,
        expected: normalizeNewlines(expectedMatch[1])
    });
}

const results = await runDotnetPrograms(programs, {maxParallelism: 4});
programs.forEach(({id, expected}, index) => {
    const {code, stdout, stderr} = results[index];
    if (code === 0 && stdout === expected) {
        console.log(`PASS ${id}`);
        return;
    }

    console.error(`FAIL ${id}`);
    if (code !== 0) console.error(stderr || `dotnet exited with code ${code}`);
    else console.error(`stdout mismatch\nexpected: ${JSON.stringify(expected)}\nactual:   ${JSON.stringify(stdout)}`);
    failed += 1;
});

console.log(`Article examples: ${articles.length - failed}/${articles.length} passed on .NET 11.`);
if (failed > 0) process.exitCode = 1;