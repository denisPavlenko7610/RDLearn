import type {PGlite} from '@electric-sql/pglite';
import type {Interpreter, ScriptResult} from './script-worker.ts';
import {splitStatements} from './statements.ts';

const columnSeparator = ' | ';

interface PostgresError {
    message: string;
    code?: string;
    position?: string;
    detail?: string;
    hint?: string;
}

const isPostgresError = (error: unknown): error is PostgresError =>
    error instanceof Error && 'code' in error && 'severity' in error;

/** Values stay as the server wrote them: `t` and not `true`, `{1,2}` and not a list. */
const asText = new Proxy({}, {get: () => (value: string) => value});

const showValue = (value: string | null) => (value === null ? 'NULL' : value.replace(/\r?\n/g, '\\n'));

function describe(error: PostgresError): string {
    const {message, detail, hint} = error;
    return [message, detail && `DETAIL: ${detail}`, hint && `HINT: ${hint}`].filter(Boolean).join('\n');
}

/** Runs the statements one by one, as psql does, and prints every result as rows under the column names. */
async function execute(db: PGlite, source: string, write: (line: string) => void): Promise<ScriptResult> {
    let printed = false;
    for (const {text, start} of splitStatements(source)) {
        try {
            const {fields, rows} = await db.query<(string | null)[]>(text, [], {
                rowMode: 'array',
                parsers: asText,
                onNotice: ({severity, message}) => write(`${severity}: ${message}`),
            });
            if (!fields.length) continue;
            if (printed) write('');
            printed = true;
            write(fields.map(({name}) => name).join(columnSeparator));
            for (const row of rows) write(row.map(showValue).join(columnSeparator) || "''");
        } catch (error) {
            if (!isPostgresError(error)) throw error;
            const place = start + (error.position ? Number(error.position) - 1 : 0);
            const before = source.slice(0, place).split('\n');
            const line = before.length;
            // Class 42 is about the text of the statement: a wrong word, an unknown table or column.
            return error.code?.startsWith('42') && error.code !== '42501'
                ? {outcome: 'compile-error', message: describe(error), line, column: before.at(-1)!.length + 1}
                : {outcome: 'runtime-error', message: `${describe(error)}\nСтрока ${line}`};
        }
    }
    return {outcome: 'completed'};
}

const clean = `
DO $$
DECLARE item text;
BEGIN
    FOR item IN SELECT nspname FROM pg_namespace WHERE nspname !~ '^pg_' AND nspname <> 'information_schema' LOOP
        EXECUTE format('DROP SCHEMA %I CASCADE', item);
    END LOOP;
    FOR item IN SELECT rolname FROM pg_roles WHERE rolname !~ '^pg_' AND rolname <> current_user LOOP
        EXECUTE format('DROP OWNED BY %I', item);
        EXECUTE format('DROP ROLE %I', item);
    END LOOP;
END $$;
CREATE SCHEMA public;
GRANT USAGE ON SCHEMA public TO PUBLIC;
`;

/**
 * A server starts for seconds, so one works for all runs and is emptied before each of them.
 * What cannot be emptied is replaced.
 */
export function createPostgres(first: PGlite, startServer: () => Promise<PGlite>): Interpreter {
    let server = first;
    const prepare = async (database: string) => {
        await server.query('ROLLBACK');
        await server.query('RESET SESSION AUTHORIZATION');
        await server.query('DISCARD ALL');
        await server.exec(clean);
        await server.exec(database);
    };
    return async (source, write, {database = '', setup = '', query} = {}) => {
        try {
            await prepare(database);
        } catch {
            server = await startServer();
            await prepare(database);
        }
        await server.exec(setup);
        const result = await execute(server, source, query === undefined ? write : () => {});
        if (query === undefined || result.outcome !== 'completed') return result;
        const checked = await execute(server, query, write);
        return checked.outcome === 'compile-error' ? {outcome: 'runtime-error', message: checked.message} : checked;
    };
}
