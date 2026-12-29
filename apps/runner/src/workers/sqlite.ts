import type {Database, SqlJsStatic, SqlValue} from 'sql.js';
import type {Interpreter, ScriptResult} from './script-worker.ts';

const memoryLimit = 32 * 1024 * 1024;
export const columnSeparator = ' | ';

function showValue(value: SqlValue): string {
    if (value === null) return 'NULL';
    if (value instanceof Uint8Array) return `x'${[...value].map(byte => byte.toString(16).padStart(2, '0')).join('')}'`;
    // One row is always one line.
    return String(value).replace(/\r?\n/g, '\\n');
}

/** Finds where the failed statement starts, or the word SQLite complains about. */
function findPlace(source: string, statementStart: number, message: string) {
    const skipped = /^(?:\s+|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*/.exec(source.slice(statementStart))?.[0].length ?? 0;
    const word = /near "([^"]+)"|no such (?:column|table|function): (\S+)/.exec(message);
    const name = (word?.[1] ?? word?.[2])?.toLowerCase();
    const start = statementStart + skipped;
    const found = name ? source.toLowerCase().indexOf(name, start) : -1;
    const before = source.slice(0, found < 0 ? start : found).split('\n');
    return {line: before.length, column: (before.at(-1)?.length ?? 0) + 1};
}

/** Runs the statements one by one and prints every result as rows under the column names. */
function execute(db: Database, source: string, write: (line: string) => void): ScriptResult {
    let printed = false;
    let start = 0;
    const statements = db.iterateStatements(source);
    for (;;) {
        let running = false;
        try {
            const {done, value: statement} = statements.next();
            if (done) return {outcome: 'completed'};
            running = true;
            const columns = statement.getColumnNames();
            if (columns.length) {
                if (printed) write('');
                printed = true;
                write(columns.join(columnSeparator));
            }
            while (statement.step()) write(statement.get().map(showValue).join(columnSeparator) || "''");
            start = source.length - statements.getRemainingSQL().length;
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            const place = findPlace(source, start, message);
            return running
                ? {outcome: 'runtime-error', message: `${message}\nСтрока ${place.line}`}
                : {outcome: 'compile-error', message, ...place};
        }
    }
}

/** The database is built again for every run, so nothing the learner changes survives. */
export function createSql(sqlite: SqlJsStatic): Interpreter {
    return async (source, write, {database = '', setup = '', query} = {}) => {
        const db = new sqlite.Database();
        try {
            db.exec(`PRAGMA hard_heap_limit = ${memoryLimit}; PRAGMA foreign_keys = ON;`);
            db.exec(database);
            db.exec(setup);
            const result = execute(db, source, query === undefined ? write : () => {});
            if (query === undefined || result.outcome !== 'completed') return result;
            const checked = execute(db, query, write);
            return checked.outcome === 'compile-error' ? {outcome: 'runtime-error', message: checked.message} : checked;
        } finally {
            db.close();
        }
    };
}
