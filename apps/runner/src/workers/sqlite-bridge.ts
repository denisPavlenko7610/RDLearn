// The database of ASP.NET Core lessons: src/RDLearn.Runner.Sqlite asks it instead of a native SQLite library.
import type {Database, SqlJsStatic, SqlValue} from 'sql.js';

/** A value with the letter of its type in front, because a number of JavaScript does not tell 5 from 5.0. */
type Tagged = string | null;

/** What the published types of sql.js leave out. */
interface Extras {
    create_aggregate(name: string, functions: Record<string, unknown>): void;
}

interface Result {
    columns: string[];
    declared: (string | null)[];
    rows: Tagged[][];
    /** How many rows the statement has changed; -1 when it only reads. */
    changes: number;
}

const memoryLimit = 64 * 1024 * 1024;
const extendedCodes: [string, number][] = [
    ['UNIQUE constraint failed', 2067],
    ['FOREIGN KEY constraint failed', 787],
    ['NOT NULL constraint failed', 1299],
    ['CHECK constraint failed', 275],
    ['constraint failed', 19],
    ['database is locked', 5],
];

function write(value: SqlValue | bigint): Tagged {
    if (value === null) return null;
    if (typeof value === 'bigint') return `i${value}`;
    if (typeof value === 'number') return `r${value}`;
    if (typeof value === 'string') return `t${value}`;
    return `b${btoa(Array.from(value, byte => String.fromCharCode(byte)).join(''))}`;
}

function read(value: Tagged): SqlValue {
    if (value === null) return null;
    const text = value.slice(1);
    if (value[0] === 't') return text;
    if (value[0] === 'b') return Uint8Array.from(atob(text), letter => letter.charCodeAt(0));
    // A whole number that does not fit goes as text; the type of the column turns it back.
    return Number.isSafeInteger(Number(text)) || value[0] === 'r' ? Number(text) : text;
}

/** Entity Framework Core keeps decimal numbers as text and counts them with functions of its own. */
function addFunctions(db: Database) {
    const decimal = (value: number) => {
        const text = String(Number(value.toFixed(10)));
        return text.includes('.') ? text : `${text}.0`;
    };
    const binary = (name: string, count: (left: number, right: number) => SqlValue) =>
        db.create_function(name, ((left: SqlValue, right: SqlValue) =>
            left === null || right === null ? null : count(Number(left), Number(right))) as never);
    binary('ef_add', (left, right) => decimal(left + right));
    binary('ef_multiply', (left, right) => decimal(left * right));
    binary('ef_divide', (left, right) => decimal(left / right));
    binary('ef_mod', (left, right) => decimal(left % right));
    binary('ef_compare', (left, right) => Math.sign(left - right));
    db.create_function('ef_negate', ((value: SqlValue) => (value === null ? null : decimal(-Number(value)))) as never);
    db.create_function('regexp', ((pattern: SqlValue, input: SqlValue) =>
        pattern === null || input === null ? null : Number(new RegExp(String(pattern)).test(String(input)))) as never);
    const collect = (name: string, finish: (values: number[]) => SqlValue) =>
        (db as unknown as Extras).create_aggregate(name, {
            init: () => [] as number[],
            step: (values: number[], value: SqlValue) => (value === null ? values : [...values, Number(value)]),
            finalize: finish,
        });
    const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
    collect('ef_sum', values => decimal(sum(values)));
    collect('ef_avg', values => (values.length ? decimal(sum(values) / values.length) : null));
    collect('ef_max', values => (values.length ? decimal(Math.max(...values)) : null));
    collect('ef_min', values => (values.length ? decimal(Math.min(...values)) : null));
}

function run(db: Database, sql: string, parameters: Record<string, Tagged>): Result[] {
    const values = Object.fromEntries(Object.entries(parameters).map(([name, value]) => [name, read(value)]));
    const results: Result[] = [];
    for (const statement of db.iterateStatements(sql)) {
        statement.bind(values);
        const rows: Tagged[][] = [];
        const getRow = statement.get as (parameters: null, options: {useBigInt: boolean}) => (SqlValue | bigint)[];
        while (statement.step()) rows.push(getRow.call(statement, null, {useBigInt: true}).map(write));
        const columns = statement.getColumnNames();
        const isChange = /^\s*(?:INSERT|UPDATE|DELETE|REPLACE)\b/i.test(statement.getSQL());
        results.push({columns, declared: columns.map(() => null), rows, changes: isChange ? db.getRowsModified() : -1});
    }
    return results;
}

/** What the C# side imports as `globalThis.rdlearnSqlite`, and a way to forget everything between programs. */
export function createSqliteBridge(sqlite: SqlJsStatic) {
    /** The files of the program: they live until the next run. */
    const files = new Map<string, Database>();
    const connections = new Map<number, {db: Database; isPrivate: boolean}>();
    let count = 0;
    const create = () => {
        const db = new sqlite.Database();
        db.exec(`PRAGMA hard_heap_limit = ${memoryLimit};`);
        addFunctions(db);
        return db;
    };
    const [
        {
            values: [[version]],
        },
    ] = new sqlite.Database().exec('SELECT sqlite_version()');
    const bridge = {
        version: () => version,
        open(name: string, foreignKeys: boolean) {
            const db = files.get(name) ?? create();
            if (name) files.set(name, db);
            db.exec(`PRAGMA foreign_keys = ${foreignKeys ? 'ON' : 'OFF'};`);
            connections.set(++count, {db, isPrivate: !name});
            return count;
        },
        close(connection: number) {
            const found = connections.get(connection);
            connections.delete(connection);
            if (found?.isPrivate) found.db.close();
        },
        exists: (name: string) => files.has(name),
        run(connection: number, sql: string, parameters: string) {
            try {
                return JSON.stringify({results: run(connections.get(connection)!.db, sql, JSON.parse(parameters))});
            } catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                return JSON.stringify({
                    error: message,
                    code: extendedCodes.find(([part]) => message.includes(part))?.[1] ?? 1,
                });
            }
        },
    };
    return {
        bridge,
        /** Every program starts without files, as on a new computer. */
        reset() {
            for (const db of files.values()) db.close();
            files.clear();
            connections.clear();
        },
    };
}
