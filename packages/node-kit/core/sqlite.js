import {codeError, host} from './host.js';

class StatementSync {
    #database;
    #sql;
    constructor(database, sql) {
        this.#database = database;
        this.#sql = sql;
        database.ask('check', sql, []);
    }
    #ask(action, values) {
        const [first, ...rest] = values;
        const isNamed = typeof first === 'object' && first !== null && !ArrayBuffer.isView(first);
        const check = value => {
            if (value === null || ['number', 'string', 'bigint'].includes(typeof value) || ArrayBuffer.isView(value))
                return value;
            throw codeError(
                TypeError,
                'ERR_INVALID_ARG_TYPE',
                `Provided value cannot be bound to SQLite parameter ${values.indexOf(value) + 1}.`,
            );
        };
        const parameters = isNamed
            ? {
                  names: Object.fromEntries(Object.entries(first).map(([name, value]) => [name, check(value)])),
                  rest: rest.map(check),
              }
            : {rest: values.map(check)};
        return this.#database.ask(action, this.#sql, parameters);
    }
    get(...values) {
        return this.all(...values)[0];
    }
    all(...values) {
        return this.#ask('all', values).map(row => Object.assign(Object.create(null), row));
    }
    *iterate(...values) {
        yield* this.all(...values);
    }
    run(...values) {
        return this.#ask('run', values);
    }
    get sourceSQL() {
        return this.#sql;
    }
}

/** `node:sqlite`: the same SQLite, asked at once and without waiting. */
export class DatabaseSync {
    #id;
    constructor(name, {open = true} = {}) {
        this.name = String(name);
        Object.defineProperty(this, 'name', {enumerable: false});
        if (open) this.open();
    }
    open() {
        this.#id = host.sqlite.open(this.name === ':memory:' ? '' : this.name);
    }
    get isOpen() {
        return this.#id !== undefined;
    }
    get isTransaction() {
        return this.ask('transaction', '', {});
    }
    ask(action, sql, parameters) {
        if (this.#id === undefined) throw codeError(Error, 'ERR_INVALID_STATE', 'database is not open');
        const {error, code, result} = host.sqlite.ask(this.#id, action, sql, parameters);
        if (error)
            throw codeError(Error, 'ERR_SQLITE_ERROR', error, {
                errcode: code,
                errstr: code === 1 ? 'SQL logic error' : 'constraint failed',
            });
        return result;
    }
    exec(sql) {
        this.ask('exec', sql, {});
    }
    prepare(sql) {
        return new StatementSync(this, sql);
    }
    close() {
        this.ask('close', '', {});
        this.#id = undefined;
    }
    [Symbol.dispose]() {
        if (this.isOpen) this.close();
    }
}
export const sqlite = {DatabaseSync, StatementSync};
