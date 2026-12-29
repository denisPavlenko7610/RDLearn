import {
    existing,
    fail,
    input,
    joinLines,
    lines,
    need,
    numberOption,
    option,
    readFile,
    type Call,
    type Command,
} from './command.ts';
import {
    baseName,
    childrenOf,
    create,
    demandRead,
    demandWrite,
    isFolder,
    isInside,
    mayUse,
    parentOf,
    remove,
    resolvePath,
    runRight,
    writeFile,
    type ShellState,
} from './computer.ts';

const escapePattern = (text: string) => text.replace(/[.+^${}()|[\]\\*?]/g, '\\$&');

export const wildcard = (text: string, isWild: (index: number) => boolean) =>
    new RegExp(
        '^' +
            [...text]
                .map((char, index) => (isWild(index) ? (char === '*' ? '.*' : '.') : escapePattern(char)))
                .join('') +
            '$',
    );

function patternOf(text: string): RegExp {
    return wildcard(text, index => text[index] === '*' || text[index] === '?');
}

/** 0o640 as `rw-r-----`. */
const showMode = (mode: number) =>
    [6, 3, 0]
        .map(shift => ['r', 'w', 'x'].map((letter, index) => ((mode >> shift) & (4 >> index) ? letter : '-')).join(''))
        .join('');

export const listEnvironment = (state: ShellState) =>
    joinLines(
        [...state.env]
            .filter(([, {exported}]) => exported)
            .map(([name, {value}]) => `${name}=${value}`)
            .sort(),
    );

function transfer(call: Call, move: boolean) {
    need(call, 2);
    const {files} = call.state;
    const target = call.values.at(-1)!;
    const sources = call.values.slice(0, -1);
    const targetPath = resolvePath(call.state, target);
    const intoFolder = isFolder(call.state, targetPath);
    if (sources.length > 1 && !intoFolder) fail(call, 'folder', `target '${target}' is not a directory`);
    for (const source of sources) {
        const from = existing(call, source);
        const to = intoFolder ? resolvePath(call.state, `${targetPath}/${baseName(from)}`) : targetPath;
        if (isFolder(call.state, from) && !move && !call.flags.has('-r')) {
            fail(call, 'folder', `-r not specified; omitting directory '${source}'`);
        }
        if (from === to) fail(call, 'usage', `'${source}' and '${target}' are the same file`);
        if (isInside(to, from)) fail(call, 'usage', `cannot put '${source}' into itself`);
        if (move && (from === '/' || from === call.state.cwd || isInside(call.state.cwd, from))) {
            fail(call, 'usage', `cannot move '${source}': it is in use`);
        }
        if (!isFolder(call.state, parentOf(to))) fail(call, 'path', `${target}: No such file or directory`);
        if (files.has(to) && isFolder(call.state, to) !== isFolder(call.state, from)) {
            fail(call, 'folder', `cannot overwrite '${target}'`);
        }
        const moved = [...files].filter(([path]) => path === from || isInside(path, from));
        for (const [path] of moved) {
            if (move) demandWrite(call.state, call.name, source, parentOf(path));
            else demandRead(call.state, call.name, source, path);
        }
        const copies = moved.map(([path, text]) => ({
            path: to + path.slice(from.length),
            text,
            access: call.state.access.get(path)!,
            written: call.state.written.has(path),
        }));
        // Everything is checked before the first change, so a refusal leaves the files as they were.
        demandWrite(
            call.state,
            call.name,
            target,
            files.has(to) && !isFolder(call.state, to) && !move ? to : parentOf(to),
        );
        if (move) for (const [path] of moved) remove(call.state, path);
        for (const {path, text, access, written} of copies) {
            const old = files.has(path) && !move ? call.state.access.get(path)! : undefined;
            files.set(path, text);
            call.state.access.set(path, move ? access : (old ?? {owner: call.state.user, mode: access.mode}));
            if (written) call.state.written.add(path);
            else call.state.written.delete(path);
        }
    }
    return '';
}

function cut(call: Call, fromEnd: boolean) {
    const all = lines(input(call, call.values));
    const amount = numberOption(call, '-n') ?? 10;
    return joinLines(fromEnd ? all.slice(Math.max(all.length - amount, 0)) : all.slice(0, amount));
}

function grep(call: Call): string {
    need(call, 1);
    const {flags, state} = call;
    const [text, ...paths] = call.values;
    // Select-String ignores the case on its own.
    const anyCase = flags.has('-i') || call.name.toLowerCase() === 'select-string';
    const fold = (value: string) => (anyCase ? value.toLowerCase() : value);
    const find = (source: string, label = '') => {
        const found = lines(source)
            .map((line, index) => ({line, number: index + 1}))
            .filter(({line}) => fold(line).includes(fold(text)) !== flags.has('-v'));
        if (flags.has('-c')) return [`${label}${found.length}`];
        return found.map(({line, number}) => `${label}${flags.has('-n') ? `${number}:` : ''}${line}`);
    };
    const files = !flags.has('-r')
        ? paths
        : (paths.length ? paths : ['.']).flatMap(path => {
              const root = existing(call, path);
              const prefix = path.replace(/\/+$/, '');
              return [...state.files.keys()]
                  .filter(item => isInside(item, root) && !isFolder(state, item) && !item.includes('/.git/'))
                  .sort()
                  .map(item => `${prefix}/${item.slice(root === '/' ? 1 : root.length + 1)}`);
          });
    const found =
        files.length > 1 || flags.has('-r')
            ? files.flatMap(path => find(readFile(call, path), `${path}:`))
            : find(input(call, files));
    // As in bash: nothing found is a failure for `&&`, though not a mistake.
    if (found.length === 0 || (flags.has('-c') && found.every(line => /(?:^|:)0$/.test(line)))) state.code = 1;
    return joinLines(found);
}

export const fileCommands: Command[] = [
    {names: ['pwd', 'get-location'], usage: 'pwd', run: ({state}) => `${state.cwd}\n`},
    {
        names: ['cd', 'set-location'],
        usage: 'cd <folder>|..|-',
        run: call => {
            const isBack = call.values[0] === '-';
            if (isBack && !call.state.previousCwd) fail(call, 'path', 'there is no previous folder yet');
            const path = isBack ? call.state.previousCwd! : (call.values[0] ?? '~');
            const full = existing(call, path);
            if (!isFolder(call.state, full)) fail(call, 'folder', `${path}: Not a directory`);
            if (!mayUse(call.state, full, runRight)) fail(call, 'permission', `${path}: Permission denied`);
            call.state.previousCwd = call.state.cwd;
            call.state.cwd = full;
            return isBack ? `${full}\n` : '';
        },
    },
    {
        names: ['ls', 'dir', 'get-childitem'],
        usage: 'ls [-a] [folder]',
        flags: ['-a', '-force', '-l', '-la'],
        run: call => {
            if (/^env:\/?$/i.test(call.values[0] ?? '')) return listEnvironment(call.state);
            const paths = call.values.length ? call.values : ['.'];
            const all = call.flags.has('-a') || call.flags.has('-force') || call.flags.has('-la');
            const long = call.flags.has('-l') || call.flags.has('-la');
            const show = (path: string, label = baseName(path)) => {
                const text = call.state.files.get(path);
                const name = text === null ? `${label}/` : label;
                if (!long) return name;
                const {owner, mode} = call.state.access.get(path)!;
                return `${text === null ? 'd' : '-'}${showMode(mode)}  ${owner.padEnd(8)}${String(text?.length ?? 0).padStart(6)}  ${name}`;
            };
            return paths
                .map(path => {
                    const full = existing(call, path);
                    if (!isFolder(call.state, full)) return joinLines([show(full, path)]);
                    demandRead(call.state, call.name, path, full);
                    const items = childrenOf(call.state, full).filter(item => all || !baseName(item).startsWith('.'));
                    return (paths.length > 1 ? `${path}:\n` : '') + joinLines(items.map(item => show(item)));
                })
                .join('');
        },
    },
    {
        names: ['mkdir'],
        usage: 'mkdir [-p] <folder>',
        flags: ['-p'],
        run: call => {
            need(call, 1);
            for (const path of call.values) {
                const full = resolvePath(call.state, path);
                if (call.state.files.has(full)) {
                    if (call.flags.has('-p') && isFolder(call.state, full)) continue;
                    fail(call, 'usage', `${path}: File exists`);
                }
                const missing: string[] = [];
                for (let folder = parentOf(full); !call.state.files.has(folder); folder = parentOf(folder))
                    missing.push(folder);
                if (missing.length && !call.flags.has('-p')) fail(call, 'path', `${path}: No such file or directory`);
                if (!isFolder(call.state, parentOf(missing.at(-1) ?? full)))
                    fail(call, 'folder', `${path}: Not a directory`);
                for (const folder of [...missing.reverse(), full]) create(call.state, call.name, path, folder, null);
            }
            return '';
        },
    },
    {
        names: ['touch', 'new-item'],
        usage: 'touch <file>',
        options: ['-itemtype'],
        run: call => {
            need(call, 1);
            const type = (option(call, '-itemtype') ?? 'file').toLowerCase();
            if (type !== 'file' && type !== 'directory') fail(call, 'usage', `unknown item type: ${type}`);
            for (const path of call.values) {
                const full = resolvePath(call.state, path);
                if (call.state.files.has(full)) {
                    if (call.name.toLowerCase() === 'new-item') fail(call, 'usage', `${path}: File exists`);
                    continue;
                }
                if (type === 'file') writeFile(call.state, call.name, path, '');
                else create(call.state, call.name, path, full, null);
            }
            return '';
        },
    },
    {
        names: ['cp', 'copy-item'],
        usage: 'cp [-r] <from> <to>',
        flags: ['-r', '-recurse'],
        run: call => transfer(call, false),
    },
    {names: ['mv', 'move-item'], usage: 'mv <from> <to>', run: call => transfer(call, true)},
    {
        names: ['rm', 'del', 'remove-item'],
        usage: 'rm [-r] <path>',
        flags: ['-r', '-recurse', '-f', '-force', '-rf'],
        run: call => {
            need(call, 1);
            const recursive = call.flags.has('-r') || call.flags.has('-rf');
            const force = call.flags.has('-f') || call.flags.has('-force') || call.flags.has('-rf');
            for (const path of call.values) {
                const full = resolvePath(call.state, path);
                if (!call.state.files.has(full) && force) continue;
                existing(call, path);
                if (isFolder(call.state, full) && !recursive)
                    fail(call, 'folder', `cannot remove '${path}': Is a directory`);
                if (full === '/' || full === call.state.cwd || isInside(call.state.cwd, full)) {
                    fail(call, 'usage', `refusing to remove '${path}': it is in use`);
                }
                const doomed = [...call.state.files.keys()].filter(item => item === full || isInside(item, full));
                for (const item of doomed) demandWrite(call.state, call.name, path, parentOf(item));
                for (const item of doomed) remove(call.state, item);
            }
            return '';
        },
    },
    {
        names: ['cat', 'type', 'get-content'],
        usage: 'cat <file>',
        options: ['-tail', '-totalcount'],
        run: call => {
            const text = input(call, call.values);
            const tail = numberOption(call, '-tail');
            const head = numberOption(call, '-totalcount');
            if (tail !== undefined) return joinLines(lines(text).slice(Math.max(lines(text).length - tail, 0)));
            return head === undefined ? text : joinLines(lines(text).slice(0, head));
        },
    },
    {names: ['head'], usage: 'head [-n 10] <file>', options: ['-n'], run: call => cut(call, false)},
    {names: ['tail'], usage: 'tail [-n 10] <file>', options: ['-n'], run: call => cut(call, true)},
    {
        names: ['grep', 'select-string'],
        usage: 'grep [-i] [-n] [-v] [-c] [-r] <text> <file>',
        flags: ['-i', '-n', '-v', '-c', '-r', '-pattern', '-path'],
        run: grep,
    },
    {
        names: ['sort', 'sort-object'],
        usage: 'sort [-r] [-n] <file>',
        flags: ['-r', '-n', '-descending'],
        run: call => {
            const byNumber = (left: string, right: string) => (parseFloat(left) || 0) - (parseFloat(right) || 0);
            const byText = (left: string, right: string) => (left < right ? -1 : left > right ? 1 : 0);
            const sorted = lines(input(call, call.values)).sort(call.flags.has('-n') ? byNumber : byText);
            return joinLines(call.flags.has('-r') || call.flags.has('-descending') ? sorted.reverse() : sorted);
        },
    },
    {
        names: ['uniq', 'get-unique'],
        usage: 'uniq [-c] <file>',
        flags: ['-c'],
        run: call => {
            const groups: {line: string; count: number}[] = [];
            // Only neighbours are compared, so the text is usually sorted first.
            for (const line of lines(input(call, call.values))) {
                const previous = groups.at(-1);
                if (previous?.line === line) previous.count++;
                else groups.push({line, count: 1});
            }
            return joinLines(
                groups.map(({line, count}) => (call.flags.has('-c') ? `${String(count).padStart(7)} ${line}` : line)),
            );
        },
    },
    {
        names: ['wc', 'measure-object'],
        usage: 'wc -l <file>',
        flags: ['-l', '-line'],
        run: call => {
            if (!call.flags.has('-l') && !call.flags.has('-line')) {
                fail(call, 'unsupported', 'only counting lines (-l) is supported in this terminal');
            }
            const count = lines(input(call, call.values)).length;
            return call.values.length ? `${count} ${call.values.join(' ')}\n` : `${count}\n`;
        },
    },
    {
        names: ['find'],
        usage: 'find <folder> -name "<pattern>"',
        options: ['-name', '-type'],
        run: call => {
            const path = call.values[0] ?? '.';
            const root = existing(call, path);
            const pattern = patternOf(option(call, '-name') ?? '*');
            const type = option(call, '-type');
            if (type !== undefined && type !== 'f' && type !== 'd') fail(call, 'usage', `unknown type: ${type}`);
            const prefix = path.replace(/\/+$/, '');
            return joinLines(
                [...call.state.files.keys()]
                    .filter(item => item === root || isInside(item, root))
                    .filter(item => pattern.test(baseName(item)))
                    .filter(item => type === undefined || isFolder(call.state, item) === (type === 'd'))
                    .sort()
                    .map(item =>
                        item === root ? path : `${prefix}/${item.slice(root === '/' ? 1 : root.length + 1)}`,
                    ),
            );
        },
    },
    {
        names: ['echo', 'write-output'],
        usage: 'echo <text>',
        raw: true,
        run: ({state, values}) => {
            // A ready program may print with echo; the learner's own text proves nothing.
            if (!state.script || state.written.has(state.script.path)) state.echoed = true;
            return `${values.join(' ')}\n`;
        },
    },
];
