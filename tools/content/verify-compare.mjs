import {execFileSync, spawnSync} from 'node:child_process';
import {globSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {readBlocks} from './lesson-blocks.mjs';
import {parseCompare} from '../../apps/web/src/learning/lessons/activities/compare.ts';
import {isLanguageId, languageIds} from '../../apps/web/src/learning/languages.ts';

const web = createRequire(new URL('../../apps/web/package.json', import.meta.url));
const headers = names => names.split(' ').map(name => '#include <' + name + '>').join('\n');
const main = (code, signature) => signature + ' {\n' + code + '\n}';

export function* snippets(markdown) {
    let index = 0;
    for (const {language, flags, source} of readBlocks(markdown)) {
        if (language !== 'compare') continue;
        index++;
        const block = parseCompare(flags[0], source);
        if (!block) throw new Error('invalid compare #' + index);
        if (isLanguageId(block.subject)) yield {index, id: block.subject, code: block.code};
        for (const [id, {code}] of Object.entries(block.versions)) {
            if (isLanguageId(id)) yield {index, id, code};
        }
    }
}

export function changedSnippets(markdown, previous) {
    const previousByKey = new Map(
        [...snippets(previous)].map(({index, id, code}) => [`${index}:${id}`, code]),
    );
    return [...snippets(markdown)].filter(({index, id, code}) => previousByKey.get(`${index}:${id}`) !== code);
}

export function wrap(id, code) {
    switch (id) {
        case 'java': {
            const body = /\bstatic\s+void\s+main\s*\(/.test(code) ? code
                : 'class Example {\n' + main(code, 'public static void main(String[] args)') + '\n}';
            return 'import java.util.*;\nimport java.util.function.*;\n' + body;
        }
        case 'c':
        case 'cpp': {
            const includes = id === 'c' ? 'stdio.h stdlib.h string.h stdbool.h stdint.h limits.h math.h'
                : 'iostream iomanip string vector array algorithm deque map set memory functional limits cmath type_traits';
            const body = /\bint\s+main\s*\(/.test(code) ? code : main(code, 'int main(void)');
            return headers(includes) + '\n' + body;
        }
        case 'go': {
            if (/^package\s/m.test(code)) return code;
            const imports = ['fmt', 'math', 'strconv', 'strings', 'sort', 'slices', 'time', 'bytes', 'errors']
                .filter(name => new RegExp('\\b' + name + '\\.').test(code))
                .map(name => 'import "' + name + '"');
            return ['package main', ...imports, main(code, 'func main()')].join('\n');
        }
        case 'kotlin':
            return /\bfun\s+main\s*\(/.test(code) ? code : main(code, 'fun main()');
        case 'rust':
            return /\bfn\s+main\s*\(/.test(code) ? code : main(code, 'fn main()');
        case 'swift':
            return 'import Foundation\n' + code;
        case 'php':
            return code.startsWith('<?php') ? code : '<?php\n' + code;
        default:
            return code;
    }
}

// Only compile or parse. Do not invoke the generated programs.
function command(id, dir) {
    switch (id) {
        case 'python':
            return [process.platform === 'win32' ? 'python' : 'python3', '-I', '-m', 'py_compile', 'sample.py'];
        case 'javascript':
            return [process.execPath, '--check', 'sample.mjs'];
        case 'typescript':
            return [process.execPath, join(web.resolve('typescript/package.json'), '../bin/tsc'), '--noEmit', '--skipLibCheck',
                '--target', 'es2022', '--types', '', 'sample.ts'];
        case 'java':
            return ['javac', '-proc:none', '-encoding', 'UTF-8', 'Example.java'];
        case 'csharp':
            writeFileSync(join(dir, 'Check.csproj'), '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup>' +
                '<TargetFramework>net11.0</TargetFramework><OutputType>Exe</OutputType><ImplicitUsings>enable</ImplicitUsings>' +
                '<NuGetAudit>false</NuGetAudit></PropertyGroup></Project>');
            return ['dotnet', 'build', 'Check.csproj', '--nologo', '-v:q'];
        case 'c':
        case 'cpp': {
            const cpp = id === 'cpp';
            const file = cpp ? 'sample.cpp' : 'sample.c';
            if (process.platform === 'win32' && process.env.VCToolsInstallDir)
                return ['cl', '/nologo', '/utf-8', '/Zs', cpp ? '/std:c++20' : '/std:c11', file];
            return [cpp ? process.env.CXX || 'g++' : process.env.CC || 'gcc', '-fsyntax-only', cpp ? '-std=c++20' : '-std=c11', file];
        }
        case 'php':
            return ['php', '-n', '-l', 'sample.php'];
        case 'go':
            return ['go', 'build', '-o', 'sample.bin', 'sample.go'];
        case 'kotlin':
            return ['kotlinc', '-d', 'sample.jar', 'Sample.kt'];
        case 'swift':
            return ['swiftc', '-typecheck', 'sample.swift'];
        case 'rust':
            return ['rustc', '--edition=2021', '--emit=metadata', 'sample.rs'];
        default:
            throw new Error('Unknown language ' + id);
    }
}

function* changedLessons(base) {
    if (!/^[0-9a-f]{7,40}$/i.test(base)) throw new Error('Expected --since=<commit SHA>');
    const git = (...args) => execFileSync('git', args, {encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
    const changes = git('diff', '--no-renames', '--diff-filter=AMT', '--name-status', '-z',
        base, 'HEAD', '--', ':(glob)content/courses/**/lesson.md').split('\0');
    for (let i = 0; i + 1 < changes.length; i += 2) {
        const file = changes[i + 1];
        const previous = changes[i] === 'A' ? '' : git('show', base + ':' + file);
        yield [file, changedSnippets(git('show', 'HEAD:' + file), previous)];
    }
}

export function verify(files, selected, strict, run = spawnSync, base) {
    let checked = 0, failed = 0, skipped = 0;
    const missing = new Set();
    const lessons = base === undefined
        ? Iterator.from(files).map(file => [file, snippets(readFileSync(file, 'utf8'))])
        : changedLessons(base);
    for (const [file, examples] of lessons) {
        for (const {index, id, code} of examples) {
            if (!selected.includes(id)) continue;
            if (missing.has(id)) {
                skipped++;
                continue;
            }
            const label = file + ' compare #' + index + ' [' + id + ']';
            const dir = mkdtempSync(join(tmpdir(), 'rdlearn-compare-'));
            try {
                const [exe, ...args] = command(id, dir);
                writeFileSync(join(dir, id === 'csharp' ? 'Program.cs' : args.at(-1)), wrap(id, code));
                const result = run(exe, args, {cwd: dir, encoding: 'utf8', timeout: 60000, windowsHide: true});
                if (result.error?.code === 'ENOENT') {
                    missing.add(id);
                    skipped++;
                    console.error(label + ' missing tool: ' + exe);
                } else if (result.status !== 0) {
                    failed++;
                    console.error(label, result.error?.message || result.stderr || result.stdout || result.signal);
                } else checked++;
            } finally {
                rmSync(dir, {recursive: true, force: true, maxRetries: 3});
            }
        }
    }
    console.log('compare: ' + checked + ' passed, ' + failed + ' failed, ' + skipped + ' skipped');
    return (checked > 0 || base !== undefined) && failed === 0 && (!strict || skipped === 0);
}

if (import.meta.main) {
    const args = process.argv.slice(2);
    const selected = args.find(arg => arg.startsWith('--languages='))?.slice(12).split(',') ?? languageIds;
    if (!selected.every(isLanguageId)) throw new Error('Expected languages from ' + languageIds.join(','));
    const bases = args.filter(arg => arg.startsWith('--since='));
    const base = bases[0]?.slice(8);
    if (bases.length > 1) throw new Error('Pass only one --since=<commit SHA>');
    const files = new Set();
    for (const pattern of args.filter(arg => arg !== '--strict' && !arg.startsWith('--languages='))) {
        if (pattern.startsWith('--since=')) continue;
        if (base !== undefined) throw new Error('Use --since instead of paths');
        const matches = globSync(pattern.replaceAll('\\', '/'));
        if (!matches.length) throw new Error('No lessons match ' + pattern);
        for (const file of matches) files.add(file);
    }
    if (base === undefined && !files.size) throw new Error('Pass lesson.md paths or a glob such as "content/courses/**/lesson.md"');
    if (!verify(files, selected, args.includes('--strict'), spawnSync, base)) process.exitCode = 1;
}