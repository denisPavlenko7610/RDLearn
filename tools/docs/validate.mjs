import {readdirSync, readFileSync, existsSync, statSync} from 'node:fs';
import {dirname, resolve, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const errors = [];

function markdownFiles(folder) {
    return readdirSync(folder, {withFileTypes: true}).flatMap((entry) => {
        const path = resolve(folder, entry.name);
        if (entry.isDirectory()) return markdownFiles(path);
        return entry.name.endsWith('.md') ? [path] : [];
    });
}

function markdown(path) {
    const lines = readFileSync(path, 'utf8').split(/\r?\n/);
    const visible = [];
    let fence = null;

    for (const line of lines) {
        const opening = line.match(/^[ \t]{0,3}(`{3,}|~{3,})/);
        if (!fence) {
            if (opening) {
                fence = {character: opening[1][0], length: opening[1].length};
            } else {
                visible.push(line);
            }
            continue;
        }

        const closing = line.match(/^[ \t]{0,3}(`{3,}|~{3,})[ \t]*$/);
        if (closing && closing[1][0] === fence.character && closing[1].length >= fence.length) {
            fence = null;
        }
    }

    return visible.join('\n');
}

function report(path, error) {
    errors.push(relative(root, path) + ': ' + error);
}

const taskIndex = resolve(root, 'Docs/Tasks.md');
if (!existsSync(taskIndex)) {
    report(taskIndex, 'task catalog is missing');
} else if (!/\bCF-\d+\b/.test(markdown(taskIndex))) {
    report(taskIndex, 'task catalog contains no task IDs');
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
    ...['Docs', 'content'].flatMap((folder) => markdownFiles(resolve(root, folder))),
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
    console.log('Validated internal links in ' + docs.length + ' Markdown files.');
}