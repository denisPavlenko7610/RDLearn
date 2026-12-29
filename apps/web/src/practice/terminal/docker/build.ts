/** Reads a Dockerfile and makes an image step by step; an unchanged step comes from the cache, as in BuildKit. */
import {resolvePath, type ShellState} from '../computer.ts';
import {wildcard} from '../file-commands.ts';
import {hash} from '../git/repository.ts';
import {fullName, growTree} from './catalog.ts';
import {cutTree, dockerFail, join, quote, runInside, toLine, type RunLine} from './container.ts';
import {aptLists, aptListsMb, type BuildNote} from './guest-commands.ts';
import {takeImage} from './images.ts';
import type {Container, FileTree, Image} from './model.ts';

interface Instruction {
    line: number;
    name: string;
    /** `--from=build` and other options of an instruction. */
    options: Record<string, string>;
    text: string;
}

const known = [
    'FROM',
    'RUN',
    'CMD',
    'LABEL',
    'EXPOSE',
    'ENV',
    'ADD',
    'COPY',
    'ENTRYPOINT',
    'VOLUME',
    'USER',
    'WORKDIR',
    'ARG',
    'HEALTHCHECK',
    'STOPSIGNAL',
    'SHELL',
];
const failBuild = (reason: string): never => dockerFail(`ERROR: failed to build: failed to solve: ${reason}`);

export function readDockerfile(source: string): Instruction[] {
    const found: Instruction[] = [];
    const lines = source.replaceAll('\r\n', '\n').split('\n');
    for (let index = 0; index < lines.length; index++) {
        const line = index + 1;
        let text = lines[index].trim();
        if (!text || text.startsWith('#')) continue;
        while (text.endsWith('\\') && index + 1 < lines.length) {
            const next = lines[++index].trim();
            if (!next.startsWith('#')) text = `${text.slice(0, -1).trimEnd()} ${next}`;
        }
        const [word] = text.split(/\s+/, 1);
        const name = word.toUpperCase();
        if (!known.includes(name)) failBuild(`dockerfile parse error on line ${line}: unknown instruction: ${word}`);
        let rest = text.slice(word.length).trim();
        const options: Record<string, string> = {};
        for (
            let option = /^--([\w-]+)(?:=(\S+))?\s+/.exec(rest);
            option && name !== 'RUN';
            option = /^--([\w-]+)(?:=(\S+))?\s+/.exec(rest)
        ) {
            options[option[1]] = option[2] ?? '';
            rest = rest.slice(option[0].length);
        }
        if (!rest) failBuild(`dockerfile parse error on line ${line}: ${name} requires at least one argument`);
        found.push({line, name, options, text: rest});
    }
    if (!found.length) failBuild('the Dockerfile cannot be empty');
    return found;
}

/** `["node", "server.js"]` or a line for the shell. */
export function readWords(text: string): string[] {
    if (text.startsWith('[')) {
        try {
            const words: unknown = JSON.parse(text);
            if (Array.isArray(words) && words.every(word => typeof word === 'string')) return words;
        } catch {
            // Docker, too, takes a broken list for a line of the shell.
        }
    }
    return ['/bin/sh', '-c', text];
}

/** `A=1 B="two words"`, and the old `A 1`. */
function readPairs(text: string): [string, string][] {
    const pairs = [...text.matchAll(/([\w.-]+)=("(?:[^"\\]|\\.)*"|'[^']*'|\S*)/g)];
    if (!pairs.length) {
        const [name, ...value] = text.split(/\s+/);
        return [[name, value.join(' ')]];
    }
    return pairs.map(([, name, value]) => [name, value.replace(/^(["'])(.*)\1$/, '$2')]);
}

const substitute = (text: string, values: Record<string, string>) =>
    text.replace(
        /\$(?:\{(\w+)(?::-([^}]*))?\}|(\w+))/g,
        (_, braced?: string, spare?: string, bare?: string) => values[braced ?? bare ?? ''] || (spare ?? ''),
    );

/** Files that the build may see: `.dockerignore` hides the rest. */
export function readContext(state: ShellState, folder: string): FileTree {
    const rules = (state.files.get(`${folder}/.dockerignore`) ?? '')
        .split('\n')
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('#'))
        .map(line => {
            const isException = line.startsWith('!');
            const pattern = line
                .replace(/^!/, '')
                .replace(/^\.?\//, '')
                .replace(/\/$/, '');
            const anywhere = pattern.startsWith('**/');
            const parts = pattern.replace(/^\*\*\//, '').split('/');
            return {
                isException,
                anywhere,
                parts: parts.map(part => wildcard(part, index => '*?'.includes(part[index]))),
            };
        });
    const isHidden = (path: string) => {
        const parts = path.split('/').slice(1);
        let hidden = false;
        for (const {isException, anywhere, parts: wanted} of rules) {
            const starts = anywhere ? parts.map((_, index) => index) : [0];
            if (
                starts.some(
                    from =>
                        from + wanted.length <= parts.length &&
                        wanted.every((part, index) => part.test(parts[from + index])),
                )
            )
                hidden = !isException;
        }
        return hidden;
    };
    return new Map(cutTree(state.files, folder).filter(([path]) => !isHidden(path)));
}

/** What `COPY from... to` brings: full paths inside the image. */
function copyFiles(source: FileTree, froms: string[], to: string, workdir: string): Map<string, string | null> {
    const target = join(workdir, to).replace(/\/(?:\.)?$/, '') || '/';
    const intoFolder = /(?:^|\/)\.?$/.test(to) || froms.length > 1;
    const found = new Map<string, string | null>();
    const place = (path: string) => `${target === '/' ? '' : target}/${path}`;
    for (const from of froms) {
        const clean = `/${from
            .replace(/^\.?\//, '')
            .replace(/^\.$/, '')
            .replace(/\/$/, '')}`;
        const last = clean.slice(clean.lastIndexOf('/') + 1);
        const folder = clean.slice(0, clean.lastIndexOf('/')) || '/';
        const matches = /[*?]/.test(last)
            ? cutTree(source, folder)
                  .map(([path]) => path)
                  .filter(
                      path =>
                          !path.slice(1).includes('/') &&
                          wildcard(last, index => '*?'.includes(last[index])).test(path.slice(1)),
                  )
                  .map(path => (folder === '/' ? path : folder + path))
            : [clean];
        if (!matches.length) return failBuild(`failed to compute cache key: "${from}": not found`);
        for (const path of matches) {
            const text = source.get(path);
            if (path !== '/' && text === undefined)
                return failBuild(`failed to compute cache key: failed to calculate checksum: "${path}": not found`);
            if (typeof text === 'string')
                found.set(
                    intoFolder || matches.length > 1 ? place(path.slice(path.lastIndexOf('/') + 1)) : target,
                    text,
                );
            else {
                // A folder gives what it holds and not itself.
                found.set(target, null);
                for (const [inner, value] of cutTree(source, path)) found.set(place(inner.slice(1)), value);
            }
        }
    }
    return found;
}

const cloneImage = (image: Image): Image => ({
    ...image,
    layers: [...image.layers],
    files: new Map(image.files),
    env: {...image.env},
    users: [...image.users],
    owners: {...image.owners},
    ports: [...image.ports],
    volumes: [...image.volumes],
    tools: [...image.tools],
});

/** A container that lives only while one RUN works. */
const asContainer = (image: Image): Container => ({
    id: image.id,
    name: 'build',
    imageName: 'build',
    image,
    files: image.files,
    status: 'running',
    code: 0,
    log: '',
    terminal: false,
    env: {},
    ports: [],
    mounts: [],
    networks: [],
    aliases: [],
    restart: 'no',
    autoRemove: true,
    labels: {},
    command: ['sleep', 'infinity'],
    entrypoint: [],
});

interface BuildOptions {
    folder: string;
    dockerfile?: string;
    target?: string;
    args?: Record<string, string>;
    noCache?: boolean;
}

interface Stage {
    name: string;
    image: Image;
    key: string;
}

export function build(state: ShellState, options: BuildOptions, runLine: RunLine): {image: Image; output: string} {
    const {docker} = state;
    const {folder, dockerfile = 'Dockerfile', target, args = {}} = options;
    const path = dockerfile.startsWith('/') ? dockerfile : resolvePath({...state, cwd: folder}, dockerfile);
    const source = state.files.get(path);
    if (typeof source !== 'string')
        failBuild(`failed to read dockerfile: open ${dockerfile}: no such file or directory`);
    const steps = readDockerfile(source as string);
    const context = readContext(state, folder);
    const stages: Stage[] = [];
    const values: Record<string, string> = {};
    const lines: string[] = [];
    const cached: string[] = [];
    const done: string[] = [];
    let stage: Stage | undefined;
    let shellArgs: Record<string, string> = {};
    let seconds = 0.4;
    const report = (step: string, time?: number) => {
        lines.push(time === undefined ? ` => CACHED ${step}` : ` => ${step.padEnd(64)} ${time.toFixed(1)}s`);
        (time === undefined ? cached : done).push(step.replace(/^\[.*?\] /, ''));
        seconds += time ?? 0;
    };
    const countOf = (name: string) => {
        const start = steps.findIndex(
            item => item.name === 'FROM' && new RegExp(`\\s+as\\s+${name}$`, 'i').test(item.text),
        );
        const rest = steps.slice(start + 1);
        const end = rest.findIndex(item => item.name === 'FROM');
        return (
            1 +
            (end < 0 ? rest : rest.slice(0, end)).filter(item => ['RUN', 'COPY', 'ADD', 'WORKDIR'].includes(item.name))
                .length
        );
    };
    const hasNames = steps.some(item => item.name === 'FROM' && /\s+as\s+/i.test(item.text));
    let place = 0;
    const label = () => (hasNames ? `[${stage!.name} ${++place}/${countOf(stage!.name)}]` : `[${++place}/${countAll}]`);
    const countAll = 1 + steps.filter(item => ['RUN', 'COPY', 'ADD', 'WORKDIR'].includes(item.name)).length;

    for (const {line, name, options: extra, text: raw} of steps) {
        if (name === 'ARG') {
            const [key, ...rest] = raw.split('=');
            const value =
                args[key] ?? (rest.length ? rest.join('=').replace(/^(["'])(.*)\1$/, '$2') : (values[key] ?? ''));
            if (stage) shellArgs = {...shellArgs, [key]: value};
            else values[key] = value;
            continue;
        }
        if (name === 'FROM') {
            if (stage && target && stage.name === target) break;
            const [, from, alias] = /^(\S+)(?:\s+as\s+(\S+))?$/i.exec(substitute(raw, values)) ?? [];
            if (!from) failBuild(`dockerfile parse error on line ${line}: FROM requires either one or three arguments`);
            const before = stages.find(item => item.name === from);
            let image = before?.image;
            if (!image) {
                const isNew = !docker.images.has(fullName(from));
                image = takeImage(state, from, reason =>
                    failBuild(`${from}: failed to resolve source metadata for docker.io/library/${from}: ${reason}`),
                );
                if (isNew) seconds += 3.6;
            }
            stage = {
                name: alias ?? `stage-${stages.length}`,
                image: cloneImage(image!),
                key: before?.key ?? hash(`from ${image!.id}`),
            };
            stages.push(stage);
            shellArgs = {};
            place = 0;
            lines.push(` => ${label()} FROM ${from}`);
            continue;
        }
        if (!stage) return failBuild(`dockerfile parse error on line ${line}: no build stage in current context`);
        const {image} = stage;
        const env = {...values, ...shellArgs, ...image.env};
        const text =
            name === 'RUN' || name === 'CMD' || name === 'ENTRYPOINT' || name === 'HEALTHCHECK'
                ? raw
                : substitute(raw, env);
        const step = `${name} ${extra.from ? `--from=${extra.from} ` : ''}${text}`;
        let copied: Map<string, string | null> | undefined;
        if (name === 'COPY' || name === 'ADD') {
            const words = text.startsWith('[') ? readWords(text) : text.split(/\s+/);
            if (words.length < 2)
                failBuild(
                    `dockerfile parse error on line ${line}: ${name} requires at least two arguments, but only one was provided`,
                );
            const other =
                extra.from &&
                (stages.find(item => item.name === extra.from || String(stages.indexOf(item)) === extra.from)?.image ??
                    takeImage(state, extra.from, reason => failBuild(`${extra.from}: ${reason}`)));
            copied = copyFiles(other ? other.files : context, words.slice(0, -1), words.at(-1)!, image.workdir);
        }
        const key = hash(
            JSON.stringify([stage.key, step, extra, copied ? [...copied] : 0, name === 'RUN' ? shellArgs : 0]),
        );
        const isShown = ['RUN', 'COPY', 'ADD', 'WORKDIR'].includes(name);
        const known = options.noCache ? undefined : docker.cache.get(key);
        stage.key = key;
        if (known) {
            stage.image = cloneImage(known);
            if (isShown) report(`${label()} ${step}`);
            continue;
        }
        let sizeMb = 0;
        let time = 0.1;
        switch (name) {
            case 'WORKDIR':
                image.workdir = join(image.workdir, text).replace(/(.)\/$/, '$1');
                for (const [folderPath, value] of growTree([[image.workdir, null]]))
                    if (!image.files.has(folderPath)) image.files.set(folderPath, value);
                break;
            case 'COPY':
            case 'ADD':
                for (const [full, value] of growTree(copied!))
                    if (value !== null || !image.files.has(full)) image.files.set(full, value);
                sizeMb = [...copied!.values()].reduce((sum, value) => sum + (value?.length ?? 0), 0) / 1e6;
                sizeMb += [...copied!.keys()].filter(item => /\/node_modules\/[^/]+$/.test(item)).length * 9;
                if (extra.chown) for (const full of copied!.keys()) image.owners[full] = extra.chown.split(':')[0];
                break;
            case 'RUN': {
                const note: BuildNote = {sizeMb: 0, seconds: 0.2, users: [], tools: []};
                const words = readWords(text);
                const hadLists = image.files.has(aptLists);
                const result = runInside(state, asContainer(image), toLine(words), runLine, {env: shellArgs, note});
                if (result.code !== 0) {
                    const shown = [
                        ...lines,
                        ` => ERROR ${label()} ${step}`,
                        '------',
                        ` > ${step}:`,
                        (result.stdout + result.stderr).trimEnd(),
                        '------',
                    ];
                    docker.lastBuild = {cached, done};
                    failBuild(
                        `process "/bin/sh -c ${words.slice(2).join(' ') || words.map(quote).join(' ')}" did not complete successfully: exit code: ${result.code}\n${shown.join('\n')}`,
                    );
                }
                sizeMb = Math.max(
                    0,
                    note.sizeMb -
                        (!hadLists && /\bapt(?:-get)? update\b/.test(text) && !image.files.has(aptLists)
                            ? aptListsMb
                            : 0),
                );
                time = note.seconds;
                image.users.push(...note.users);
                image.tools.push(...note.tools);
                break;
            }
            case 'ENV':
                Object.assign(image.env, Object.fromEntries(readPairs(text)));
                break;
            case 'EXPOSE':
                image.ports.push(...text.split(/\s+/).map(item => parseInt(item, 10)));
                break;
            case 'USER':
                image.user = text;
                break;
            case 'CMD':
                image.command = readWords(text);
                break;
            case 'ENTRYPOINT':
                image.entrypoint = readWords(text);
                image.command = [];
                break;
            case 'VOLUME':
                image.volumes.push(...(text.startsWith('[') ? readWords(text) : text.split(/\s+/)));
                break;
            case 'HEALTHCHECK':
                image.health = text === 'NONE' ? undefined : toLine(readWords(text.replace(/^CMD\s+/, '')));
        }
        image.layers.push({step, sizeMb});
        image.id = hash(`image ${key}`);
        docker.cache.set(key, cloneImage(image));
        if (isShown) report(`${label()} ${step}`, time);
    }
    if (!stage) return failBuild('no build stage in current context');
    if (target && stage.name !== target) return failBuild(`target stage "${target}" could not be found`);
    docker.lastBuild = {cached, done};
    const steps_ = lines.length;
    return {
        image: stage.image,
        output:
            [
                `[+] Building ${seconds.toFixed(1)}s (${steps_ + 2}/${steps_ + 2}) FINISHED`,
                ' => [internal] load build definition from ' + dockerfile,
                ...lines,
            ].join('\n') + '\n',
    };
}
