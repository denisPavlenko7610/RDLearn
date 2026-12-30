import type {Database, SqlJsStatic, SqlValue} from 'sql.js';
import {digest, hmac, pbkdf2, scrypt, type DigestName} from './node-crypto.ts';

/** Where the scripts of the Node.js kit come from: the browser fetches them, and the tests build them. */
export interface NodeKit {
    /** The kit itself or a package of npm as the text of a module. */
    read(name: string): Promise<string>;
    sqlite(): Promise<SqlJsStatic>;
}

export const nodePackages: Record<string, string[]> = {
    express: ['Router', 'Route', 'json', 'raw', 'text', 'urlencoded', 'application', 'request', 'response'],
};

const imports = /^\s*(?:import|export)\b[^'"]*['"]([^'"]+)['"]/gm;
const importCalls = /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g;
/** Old programs import them without `node:`. */
const nodeModules =
    /^(?:assert|buffer|crypto|events|fs|http|os|path|perf_hooks|process|querystring|readline|stream|timers|url|util)(?:\/[a-z]+)?$/;
const nodeGlobals =
    /\b(?:process|Buffer|setImmediate|structuredClone|AbortController|AbortSignal|URLSearchParams|TextEncoder|TextDecoder)\b|\bnew URL\(|\bfetch\(/;

/** A program of plain JavaScript starts faster without the kit. */
export function readImports(source: string) {
    const names = [...source.matchAll(imports), ...source.matchAll(importCalls)].map(([, name]) => name);
    const packages = names.filter(name => Object.hasOwn(nodePackages, name));
    const isNode =
        packages.length > 0 ||
        names.some(name => name.startsWith('node:') || nodeModules.test(name)) ||
        nodeGlobals.test(source);
    return {isNode, packages, hasDatabase: names.includes('node:sqlite')};
}

const memoryLimit = 32 * 1024 * 1024;
type Marked = {$: 'bigint' | 'bytes'; value: string};
const toHex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
const fromHex = (text: string) => Uint8Array.from(text.match(/../g) ?? [], pair => Number.parseInt(pair, 16));
const pack = (_: string, value: unknown) =>
    value instanceof Uint8Array
        ? {$: 'bytes', value: toHex(value)}
        : typeof value === 'bigint'
          ? {$: 'bigint', value: String(value)}
          : value;
const unpack = (_: string, value: Marked | null) =>
    value?.$ === 'bytes' ? fromHex(value.value) : value?.$ === 'bigint' ? BigInt(value.value) : value;

const urlParts = [
    'href',
    'origin',
    'protocol',
    'username',
    'password',
    'host',
    'hostname',
    'port',
    'pathname',
    'search',
    'hash',
] as const;
const showUrl = (url: URL) => Object.fromEntries(urlParts.map(name => [name, url[name]]));

type Parameters = {names?: Record<string, SqlValue>; rest?: SqlValue[]};

function createDatabases(sqlite: SqlJsStatic) {
    const files = new Map<string, Database>();
    const connections = new Map<number, {db: Database; isPrivate: boolean}>();
    let count = 0;
    const codes: [string, number][] = [
        ['UNIQUE constraint failed', 2067],
        ['FOREIGN KEY constraint failed', 787],
        ['NOT NULL constraint failed', 1299],
        ['CHECK constraint failed', 275],
        ['constraint failed', 19],
    ];
    const bind = (db: Database, sql: string, {names = {}, rest = []}: Parameters) => {
        const statement = db.prepare(sql);
        // A name goes without its mark, as in Node: {id: 1} for $id, :id or @id.
        const marks = [...new Set(sql.match(/[$:@][A-Za-z_]\w*/g))];
        const known = Object.fromEntries(
            marks
                .filter(mark => mark.slice(1) in names || mark in names)
                .map(mark => [mark, names[mark] ?? names[mark.slice(1)]]),
        );
        const unknown = Object.keys(names).find(
            name => !marks.includes(name) && !marks.some(mark => mark.slice(1) === name),
        );
        if (unknown) throw new Error(`Unknown named parameter '${unknown}'`);
        if (Object.keys(known).length) statement.bind(known);
        else if (rest.length) statement.bind(rest);
        return statement;
    };
    const actions: Record<string, (db: Database, sql: string, parameters: Parameters) => unknown> = {
        exec: (db, sql) => void db.exec(sql),
        check: (db, sql) => void db.prepare(sql).free(),
        all(db, sql, parameters) {
            const statement = bind(db, sql, parameters);
            const rows = [];
            while (statement.step()) rows.push(statement.getAsObject());
            statement.free();
            return rows;
        },
        run(db, sql, parameters) {
            const statement = bind(db, sql, parameters);
            statement.step();
            statement.free();
            const changes = db.getRowsModified();
            const [{values}] = db.exec('SELECT last_insert_rowid()');
            return {changes, lastInsertRowid: values[0][0]};
        },
        transaction: () => false,
    };
    return {
        open(name: string) {
            const db = files.get(name) ?? new sqlite.Database();
            if (name) files.set(name, db);
            db.exec(`PRAGMA hard_heap_limit = ${memoryLimit}; PRAGMA foreign_keys = ON;`);
            connections.set(++count, {db, isPrivate: !name});
            return count;
        },
        ask(id: number, action: string, sql: string, parameters: Parameters) {
            const {db, isPrivate} = connections.get(id)!;
            if (action === 'close') {
                if (isPrivate) db.close();
                connections.delete(id);
                return {};
            }
            try {
                return {result: actions[action](db, sql, parameters)};
            } catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                return {error: message, code: codes.find(([part]) => message.includes(part))?.[1] ?? 1};
            }
        },
        close() {
            for (const db of files.values()) db.close();
            for (const {db, isPrivate} of connections.values()) if (isPrivate) db.close();
        },
    };
}

/** What a program of Node.js gets from outside the engine. Everything goes as a text. */
export function createNodeHost(
    sqlite: SqlJsStatic | undefined,
    exit: () => void,
    readMemory: () => {used: number; total: number},
) {
    const databases = sqlite && createDatabases(sqlite);
    const answers: Record<string, (...values: never[]) => unknown> = {
        parseUrl: (input: string, base?: string) =>
            URL.canParse(input, base ?? undefined) ? showUrl(new URL(input, base ?? undefined)) : null,
        changeUrl(href: string, part: 'search', value: string) {
            const url = new URL(href);
            url[part] = value;
            return showUrl(url);
        },
        digest: (name: DigestName, bytes: Uint8Array) => digest(name, bytes),
        hmac: (name: DigestName, key: Uint8Array, bytes: Uint8Array) => hmac(name, key, bytes),
        pbkdf2,
        scrypt,
        random: (size: number) => crypto.getRandomValues(new Uint8Array(size)),
        memory: readMemory,
        exit: () => {
            exit();
            return null;
        },
        openDatabase: (name: string) => databases?.open(name),
        askDatabase: (id: number, action: string, sql: string, parameters: Parameters) =>
            databases?.ask(id, action, sql, parameters),
    };
    return {
        ask: (name: string, values: string) =>
            JSON.stringify(answers[name](...(JSON.parse(values, unpack) as never[])) ?? null, pack),
        close: () => databases?.close(),
    };
}
