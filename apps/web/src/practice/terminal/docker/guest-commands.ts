/** Programs that images bring with them: databases, package managers and compilers, each as far as lessons need it. */
import {fail, joinLines, option, type Call, type Command} from '../command.ts';
import {baseName, isInside, resolvePath, type ShellState} from '../computer.ts';
import {growTree} from './catalog.ts';
import type {ShellStep} from '../shell.ts';
import {commandOf, fullEnv, packages, quote, readJson, readRequirements} from './container.ts';
import type {Container} from './model.ts';

/** What a step of a build adds besides files. */
export interface BuildNote {
    sizeMb: number;
    seconds: number;
    users: string[];
    tools: string[];
}

const put = (state: ShellState, path: string, text: string | null) => {
    for (const [place, value] of growTree([[path, text]])) {
        if (value === null && state.files.has(place)) continue;
        state.files.set(place, value);
        if (!state.access.has(place))
            state.access.set(place, {owner: state.user, mode: value === null ? 0o755 : 0o644});
    }
};

const version = (names: string[], text: string): Command => ({
    names,
    usage: `${names[0]} --version`,
    raw: true,
    run: call => {
        if (!/^(?:-v|-V|--version|--info)$/.test(call.values[0] ?? '')) {
            fail(call, 'unsupported', 'only --version works here: programs start with the container');
        }
        return `${text}\n`;
    },
});

export const redisFile = '/data/dump.rdb';

/** Runs a line in a container that this one can reach by name. */
type Reach = (host: string, line: string) => ShellStep | undefined;

/** `redis-cli -h db`: the same client asks a neighbour, and the answer comes from there. */
function askNeighbour(call: Call, reach: Reach, host: string, port: number, line: string): string {
    const result = reach(host, line);
    if (!result) return fail(call, 'docker', `could not connect to server at ${host}:${port}: Name does not resolve`);
    if (result.code === 127)
        return fail(call, 'docker', `could not connect to server at ${host}:${port}: Connection refused`);
    if (result.code) return fail(call, 'docker', result.stderr.trimEnd(), result.code);
    return result.stdout;
}

const isAway = (host: string | undefined): host is string =>
    host !== undefined && host !== 'localhost' && host !== '127.0.0.1';

const redisCommand = (container: Container, reach: Reach): Command => ({
    names: ['redis-cli'],
    usage: 'redis-cli [-h host] SET <key> <value> | GET <key>',
    raw: true,
    run: call => {
        const {state} = call;
        const at = call.values.indexOf('-h');
        const host = at < 0 ? undefined : call.values[at + 1];
        const values = at < 0 ? call.values : call.values.toSpliced(at, 2);
        if (isAway(host)) return askNeighbour(call, reach, host, 6379, `redis-cli ${values.map(quote).join(' ')}`);
        const pairs = new Map(
            (state.files.get(redisFile) ?? '')
                .split('\n')
                .filter(Boolean)
                .map(line => line.split('=', 2) as [string, string]),
        );
        const [name, key, value] = values;
        const save = () => {
            // With `--appendonly yes` every change goes to the disk at once.
            if (!commandOf(container).includes('--appendonly') && container.lastSaved === undefined)
                container.lastSaved = state.files.get(redisFile) ?? null;
            put(state, redisFile, joinLines([...pairs].map(pair => pair.join('='))));
        };
        switch (name?.toUpperCase()) {
            case 'SAVE':
                container.lastSaved = undefined;
                return 'OK\n';
            case 'PING':
                return 'PONG\n';
            case 'SET':
                if (value === undefined) fail(call, 'usage', "ERR wrong number of arguments for 'set' command");
                pairs.set(key, value);
                save();
                return 'OK\n';
            case 'GET':
                return pairs.has(key) ? `"${pairs.get(key)}"\n` : '(nil)\n';
            case 'INCR': {
                const next = Number(pairs.get(key) ?? 0) + 1;
                pairs.set(key, String(next));
                save();
                return `(integer) ${next}\n`;
            }
            case 'DEL': {
                const had = pairs.delete(key);
                save();
                return `(integer) ${had ? 1 : 0}\n`;
            }
            case 'KEYS':
                return pairs.size
                    ? joinLines([...pairs.keys()].map((item, index) => `${index + 1}) "${item}"`))
                    : '(empty array)\n';
            default:
                return fail(call, 'unsupported', 'SET, GET, INCR, DEL, KEYS, SAVE and PING work in this terminal');
        }
    },
});

/** Tables live in the folder of the database, so they stay exactly where a volume keeps them. */
function runSql(call: Call, folder: string, sql: string): string {
    const {state} = call;
    const fileOf = (table: string) => `${folder}/${table.toLowerCase()}`;
    const readTable = (table: string) => {
        const text = state.files.get(fileOf(table));
        if (typeof text !== 'string') fail(call, 'docker', `ERROR:  relation "${table}" does not exist`);
        return text
            .trimEnd()
            .split('\n')
            .map(line => line.split('\t'));
    };
    const created = /^create table (?:if not exists )?(\w+)\s*\((.+)\)$/is.exec(sql);
    if (created) {
        const columns = created[2].split(/,(?![^(]*\))/).map(item => item.trim().split(/\s+/)[0]);
        if (!state.files.has(fileOf(created[1]))) put(state, fileOf(created[1]), `${columns.join('\t')}\n`);
        return 'CREATE TABLE\n';
    }
    const added = /^insert into (\w+)\s*(?:\(([^)]*)\))?\s*values\s*(.+)$/is.exec(sql);
    if (added) {
        const [columns] = readTable(added[1]);
        const given = added[2]?.split(',').map(item => item.trim()) ?? columns;
        const rows = [...added[3].matchAll(/\(((?:'[^']*'|[^)'])*)\)/g)].map(([, list]) => {
            const values = [...list.matchAll(/'([^']*)'|([^,\s]+)/g)].map(match => match[1] ?? match[2]);
            return columns.map(column => values[given.indexOf(column)] ?? '').join('\t');
        });
        state.files.set(fileOf(added[1]), (state.files.get(fileOf(added[1])) ?? '') + joinLines(rows));
        return `INSERT 0 ${rows.length}\n`;
    }
    const counted = /^select count\(\*\) from (\w+)$/i.exec(sql);
    if (counted) return ` count \n-------\n ${String(readTable(counted[1]).length - 1).padStart(5)}\n(1 row)\n`;
    const read = /^select \* from (\w+)$/i.exec(sql);
    if (read) {
        const [head, ...rows] = readTable(read[1]);
        const widths = head.map((_, index) => Math.max(...[head, ...rows].map(row => (row[index] ?? '').length)));
        const show = (row: string[]) => ` ${row.map((cell, index) => cell.padEnd(widths[index])).join(' | ')} `;
        const footer = `(${rows.length} ${rows.length === 1 ? 'row' : 'rows'})`;
        return joinLines([show(head), widths.map(width => '-'.repeat(width + 2)).join('+'), ...rows.map(show), footer]);
    }
    return fail(call, 'unsupported', 'CREATE TABLE, INSERT and SELECT * FROM table work in this terminal');
}

const psqlCommand = (container: Container, reach: Reach): Command => ({
    names: ['psql'],
    usage: 'psql [-h host] -U <user> [-d database] -c "SELECT * FROM table"',
    options: ['-h', '-U', '-d', '-c'],
    run: call => {
        const host = option(call, '-h');
        if (isAway(host)) {
            const from = option(call, '-U') ?? call.state.user;
            const words = [
                'psql',
                '-U',
                from,
                '-d',
                option(call, '-d') ?? call.values[0] ?? from,
                '-c',
                option(call, '-c') ?? '',
            ];
            return askNeighbour(call, reach, host, 5432, words.map(quote).join(' '));
        }
        const env = fullEnv(container);
        const owner = env.POSTGRES_USER ?? 'postgres';
        const user = option(call, '-U') ?? call.state.user;
        if (user !== owner)
            fail(
                call,
                'docker',
                `error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: FATAL:  role "${user}" does not exist`,
                2,
            );
        const database = option(call, '-d') ?? call.values[0] ?? user;
        const sql = option(call, '-c');
        if (sql === undefined)
            fail(call, 'unsupported', 'pass a query with -c: a dialogue does not work in this terminal');
        if (![env.POSTGRES_DB ?? owner, 'postgres'].includes(database))
            fail(
                call,
                'docker',
                `error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: FATAL:  database "${database}" does not exist`,
                2,
            );
        return sql
            .split(';')
            .map(item => item.trim())
            .filter(Boolean)
            .map(item => runSql(call, `${env.PGDATA}/base/${database}`, item))
            .join('');
    },
});

const readyCommand = (container: Container, reach: Reach): Command => ({
    names: ['pg_isready'],
    usage: 'pg_isready [-U user]',
    raw: true,
    run: call => {
        const at = call.values.indexOf('-h');
        if (at >= 0 && isAway(call.values[at + 1]))
            return askNeighbour(call, reach, call.values[at + 1], 5432, 'pg_isready');
        const socket = '/var/run/postgresql:5432';
        if (!container.warming) return `${socket} - accepting connections\n`;
        return fail(call, 'docker', `${socket} - rejecting connections`);
    },
});

/** `express` becomes a folder of `node_modules`; `--omit=dev` leaves the tools of the developer out. */
function installNode(call: Call, note: BuildNote): string {
    const {state, values} = call;
    const [action, ...rest] = values;
    const text = state.files.get(resolvePath(state, 'package.json'));
    const manifest = readJson(text) as
        (ReturnType<typeof readJson> & {devDependencies?: Record<string, string>}) | undefined;
    const names = rest.filter(item => !item.startsWith('-'));
    if (typeof text !== 'string')
        fail(
            call,
            'path',
            `error code ENOENT\nnpm error Could not read package.json: open '${resolvePath(state, 'package.json')}'`,
            254,
        );
    if (!manifest) fail(call, 'usage', 'error code EJSONPARSE');
    if (action === 'ci' && !state.files.has(resolvePath(state, 'package-lock.json')))
        fail(call, 'path', 'error The `npm ci` command can only install with an existing package-lock.json', 1);
    const withDev = !rest.some(item => item === '--omit=dev' || item === '--production');
    const wanted = [
        ...Object.keys(manifest.dependencies ?? {}),
        ...(withDev ? Object.keys(manifest.devDependencies ?? {}) : []),
        ...names,
    ];
    for (const name of wanted)
        put(state, resolvePath(state, `node_modules/${name}/package.json`), `{"name":"${name}"}\n`);
    const dev = withDev ? Object.keys(manifest.devDependencies ?? {}).length : 0;
    note.sizeMb += (wanted.length - dev) * 9 + dev * 45;
    note.seconds += 6 + wanted.length * 2.1;
    return `added ${wanted.length * 31 + 7} packages in ${Math.round(6 + wanted.length * 2.1)}s\n`;
}

const npmCommand = (note: BuildNote): Command => ({
    names: ['npm'],
    usage: 'npm ci | npm install | npm run <script>',
    raw: true,
    run: call => {
        const {state, values} = call;
        const [action, name] = values;
        if (/^(?:-v|--version)$/.test(action ?? '')) return '11.6.2\n';
        if (/^(?:install|i)$/.test(action ?? '') && values.some(item => item === '-g' || item === '--global')) {
            const packageName = values.slice(1).find(item => !item.startsWith('-')) ?? 'npm';
            const folder = `/usr/local/lib/node_modules/${packageName}`;
            if (state.user !== 'root')
                fail(
                    call,
                    'permission',
                    `error code EACCES\nnpm error Error: EACCES: permission denied, mkdir '${folder}'`,
                    243,
                );
            put(state, `${folder}/package.json`, '{}\n');
            note.sizeMb += 14;
            return 'added 1 package in 2s\n';
        }
        if (action === 'ci' || action === 'install' || action === 'i') return installNode(call, note);
        const script = action === 'run' ? name : action === 'test' ? 'test' : undefined;
        if (script !== 'build' && script !== 'test')
            fail(call, 'unsupported', 'ci, install, run build and test work in this terminal');
        const manifest = readJson(state.files.get(resolvePath(state, 'package.json'))) as
            {scripts?: Record<string, string>; devDependencies?: Record<string, string>} | undefined;
        const line = manifest?.scripts?.[script];
        if (!line) fail(call, 'usage', `error Missing script: "${script}"`);
        const [tool] = line.split(' ');
        const isTool = Object.hasOwn(manifest?.devDependencies ?? {}, tool);
        if (isTool && !state.files.has(resolvePath(state, `node_modules/${tool}`)))
            fail(call, 'unknown-command', `sh: ${tool}: not found`, 127);
        note.seconds += 7.4;
        if (script === 'test') return `> ${line}\n# pass 12\n# fail 0\n`;
        const page = state.files.get(resolvePath(state, 'index.html')) ?? '<div id="root"></div>\n';
        put(state, resolvePath(state, 'dist/index.html'), page);
        put(state, resolvePath(state, 'dist/assets/index.js'), '/* built */\n');
        note.sizeMb += 0.4;
        return `> ${line}\ndist/index.html\ndist/assets/index.js\n✓ built in 2.31s\n`;
    },
});

const pipCommand = (note: BuildNote): Command => ({
    names: ['pip', 'pip3'],
    usage: 'pip install -r requirements.txt',
    raw: true,
    run: call => {
        const {state, values} = call;
        if (values[0] !== 'install') fail(call, 'unsupported', 'only "pip install" works in this terminal');
        const list = values.indexOf('-r');
        const path = values[list + 1];
        if (list > 0 && typeof state.files.get(resolvePath(state, path)) !== 'string')
            fail(
                call,
                'path',
                `ERROR: Could not open requirements file: [Errno 2] No such file or directory: '${path}'`,
            );
        const names =
            list > 0
                ? readRequirements(state.files.get(resolvePath(state, path)))
                : values.slice(1).filter(item => !item.startsWith('-'));
        const all = names.includes('fastapi') ? [...new Set([...names, 'uvicorn'])] : names;
        for (const name of all) put(state, `${packages}/${name}/__init__.py`, '');
        note.sizeMb += all.length * (values.includes('--no-cache-dir') ? 11 : 17);
        note.seconds += 5 + all.length * 1.8;
        return `Successfully installed ${all.join(' ')}\n`;
    },
});

const dotnetCommand = (container: Container, note: BuildNote): Command => ({
    names: ['dotnet'],
    usage: 'dotnet publish -c Release -o <folder>',
    raw: true,
    run: call => {
        const {state, values} = call;
        const [action, ...rest] = values;
        if (/^--(?:version|info)$/.test(action ?? '')) return '10.0.101\n';
        if (!container.image.tools.includes('dotnet-sdk'))
            fail(
                call,
                'usage',
                `The command could not be loaded: no .NET SDKs were found, this image only runs programs`,
                145,
            );
        const given = rest.find(item => item.endsWith('.csproj'));
        const projects = [...state.files.keys()].filter(
            path =>
                (given
                    ? path === resolvePath(state, given)
                    : isInside(path, state.cwd) && !path.slice(state.cwd.length + 1).includes('/')) &&
                path.endsWith('.csproj'),
        );
        if (!projects.length)
            fail(
                call,
                'path',
                'MSBUILD : error MSB1003: Specify a project or solution file. The current working directory does not contain a project or solution file.',
            );
        const name = baseName(projects[0]).replace(/\.csproj$/, '');
        const folder = projects[0].slice(0, -name.length - '/.csproj'.length) || '/';
        const assets = `${folder}/obj/project.assets.json`;
        const needsRestore = !state.files.has(assets);
        if (action === 'restore' || (needsRestore && !rest.includes('--no-restore'))) {
            put(state, assets, '{}\n');
            note.seconds += 9.3;
            note.sizeMb += 48;
        } else if (needsRestore)
            fail(
                call,
                'path',
                `error NETSDK1004: Assets file '${assets}' not found. Run a NuGet package restore to generate this file.`,
            );
        if (action === 'restore') return `  Restored ${projects[0]} (in 9.3 sec).\n`;
        if (action !== 'publish' && action !== 'build' && action !== 'test')
            fail(call, 'unsupported', 'restore, build, test and publish work in this terminal');
        note.seconds += 6.1;
        if (action === 'test') return 'Passed!  - Failed: 0, Passed: 12, Skipped: 0, Total: 12\n';
        const output = rest[rest.findIndex(item => item === '-o' || item === '--output') + 1];
        const target =
            action === 'publish' && output && output !== rest[0]
                ? resolvePath(state, output)
                : `${folder}/bin/Release/net10.0`;
        put(state, `${target}/${name}.dll`, `${name}\n`);
        put(state, `${target}/appsettings.json`, state.files.get(`${folder}/appsettings.json`) ?? '{}\n');
        note.sizeMb += 3;
        return `  ${name} -> ${target}/\n`;
    },
});

export const aptLists = '/var/lib/apt/lists/index';
export const aptListsMb = 21;
const weights: Record<string, number> = {'build-essential': 290, git: 60, 'python3-dev': 40, ffmpeg: 310};
const weightOf = (name: string) => weights[name] ?? 12;

const systemPackages = (note: BuildNote): Command[] => [
    {
        names: ['apt-get', 'apt'],
        usage: 'apt-get update && apt-get install -y <package>',
        raw: true,
        run: call => {
            const {state, values} = call;
            if (state.user !== 'root')
                fail(
                    call,
                    'permission',
                    'E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)',
                    100,
                );
            const names = values.slice(1).filter(item => !item.startsWith('-'));
            if (values[0] === 'update') {
                put(state, aptLists, 'packages\n');
                note.sizeMb += aptListsMb;
                note.seconds += 3.2;
                return 'Reading package lists...\n';
            }
            if (values[0] === 'purge' || values[0] === 'remove') {
                // Only what this very step brought gets lighter: a layer below keeps its weight.
                const isWhole = values.includes('--auto-remove') || values.includes('--autoremove');
                for (const name of names) note.sizeMb -= isWhole && note.tools.includes(name) ? weightOf(name) : 0;
                note.seconds += 1.1;
                return joinLines(names.map(name => `Removing ${name} ...`));
            }
            if (values[0] !== 'install')
                fail(call, 'unsupported', 'only update, install and purge work in this terminal');
            if (!state.files.has(aptLists)) fail(call, 'usage', `E: Unable to locate package ${names[0]}`, 100);
            if (!values.some(item => /^-(?:y|yq|qy|-yes)$/.test(item)))
                fail(call, 'usage', 'Do you want to continue? [Y/n] Abort.');
            note.tools.push(...names);
            note.sizeMb += names.reduce((sum, name) => sum + weightOf(name), 0);
            note.seconds += 4.5;
            return joinLines(names.map(name => `Setting up ${name} ...`));
        },
    },
    {
        names: ['apk'],
        usage: 'apk add --no-cache <package>',
        raw: true,
        run: call => {
            const {state, values} = call;
            if (state.user !== 'root')
                fail(call, 'permission', 'ERROR: Unable to lock database: Permission denied', 99);
            const names = values.slice(1).filter(item => !item.startsWith('-'));
            if (values[0] !== 'add') fail(call, 'unsupported', 'only "apk add" works in this terminal');
            note.tools.push(...names);
            note.sizeMb += names.length * 3 + (values.includes('--no-cache') ? 0 : 3);
            note.seconds += 1.4;
            return joinLines([...names.map(name => `Installing ${name}`), 'OK']);
        },
    },
    {
        names: ['adduser', 'useradd', 'addgroup', 'groupadd'],
        usage: 'adduser -D <name>',
        raw: true,
        run: call => {
            const name = call.values.filter(item => !item.startsWith('-')).at(-1);
            if (!name) fail(call, 'usage', 'a name is missing');
            if (call.state.user !== 'root')
                fail(call, 'permission', 'Only root may add a user or group to the system.');
            note.users.push(name);
            return '';
        },
    },
];

/** Commands of the image of a container; what it does not hold, its shell does not find. */
export const guestCommands = (
    container: Container,
    {note = {sizeMb: 0, seconds: 0, users: [], tools: []}, reach}: {note?: BuildNote; reach: Reach},
): Command[] => [
    redisCommand(container, reach),
    psqlCommand(container, reach),
    readyCommand(container, reach),
    npmCommand(note),
    pipCommand(note),
    dotnetCommand(container, note),
    ...systemPackages(note),
    version(['node'], 'v24.12.0'),
    version(['python', 'python3'], 'Python 3.14.2'),
    {
        names: ['nginx'],
        usage: 'nginx -t',
        raw: true,
        run: call => {
            if (call.values.join(' ') === '-s reload') return '';
            if (call.values[0] === '-v') return 'nginx version: nginx/1.29.4\n';
            if (call.values[0] !== '-t') fail(call, 'unsupported', 'only -t, -v and -s reload work here');
            return 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful\n';
        },
    },
];
