import {readdirSync, readFileSync, existsSync, statSync} from 'node:fs';
import {dirname, resolve, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const taskFolder = resolve(root, 'Tasks');
const index = resolve(taskFolder, 'README.md');
const errors = [];

function markdownFiles(folder) {
    return readdirSync(folder, {withFileTypes: true}).flatMap((entry) => {
        const path = resolve(folder, entry.name);
        if (entry.isDirectory()) return markdownFiles(path);
        return entry.name.endsWith('.md') ? [path] : [];
    });
}

function markdown(path) {
    return readFileSync(path, 'utf8').replace(/^(?:\x60{3,}|~{3,}).*?^(?:\x60{3,}|~{3,})[ \t]*$/gms, '');
}

function report(path, error) {
    errors.push(relative(root, path) + ': ' + error);
}

const taskFiles = markdownFiles(taskFolder);
const firstLocation = new Map();
const indexedFiles = new Set();
const ranges = [...markdown(index).matchAll(/^\| CF-(\d+)–(\d+) \| \[[^\]]+\]\(([^)]+)\) \|$/gm)];
let nextId = 1;
for (const [, start, end, target] of ranges) {
    const first = Number(start);
    const last = Number(end);
    const path = resolve(taskFolder, target);
    if (first !== nextId || last < first) report(index, 'invalid or discontinuous range ' + start + '–' + end);
    nextId = last + 1;
    if (indexedFiles.has(path) || !taskFiles.includes(path)) {
        report(index, 'duplicate or missing task file ' + target);
        continue;
    }
    indexedFiles.add(path);
    const entries = [...markdown(path).matchAll(/^- CF-(\d+)\s+(.+)$/gm)];
    for (const [, raw] of entries) {
        const id = Number(raw);
        if (firstLocation.has(id)) report(path, 'duplicate CF-' + raw);
        firstLocation.set(id, path);
    }
    const ids = entries.map(([, raw]) => Number(raw));
    if (ids.length !== last - first + 1 || ids.some((id, offset) => id !== first + offset)) {
        report(path, 'task IDs do not match the index range in order');
    }
}
if (nextId < 2219) report(index, 'the registry must preserve CF-001–2218');
for (const path of taskFiles) {
    if (/^- CF-\d+\s+/m.test(markdown(path)) && !indexedFiles.has(path)) report(path, 'task file missing from index');
}

const headingCache = new Map();
function anchors(path) {
    if (!headingCache.has(path)) {
        const ids = new Set();
        for (const [, title] of markdown(path).matchAll(/^#{1,6}\s+(.+?)\s*$/gm)) {
            const base = title.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
            let id = base;
            for (let suffix = 1; ids.has(id); suffix++) id = base + '-' + suffix;
            ids.add(id);
        }
        headingCache.set(path, ids);
    }
    return headingCache.get(path);
}

const docs = [
    ...['AGENTS.md', 'README.md', 'apps/web/README.md'].map((path) => resolve(root, path)),
    ...['Docs', 'Tasks', 'content'].flatMap((folder) => markdownFiles(resolve(root, folder))),
];

for (const path of docs) {
    for (const [, target] of markdown(path).matchAll(/\]\(([^)\s]+)\)/g)) {
        if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(target)) continue;
        const [linkPath, fragment] = target.split('#', 2);
        const destination = linkPath ? resolve(dirname(path), decodeURIComponent(linkPath)) : path;
        if (!existsSync(destination)) {
            report(path, 'missing link target ' + target);
        } else if (fragment && statSync(destination).isFile() && destination.endsWith('.md') &&
            !anchors(destination).has(decodeURIComponent(fragment))) {
            report(path, 'missing heading ' + target);
        }
    }
}

if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
} else {
    console.log('Validated ' + firstLocation.size + ' unique task IDs and internal links in ' + docs.length + ' Markdown files.');
}
