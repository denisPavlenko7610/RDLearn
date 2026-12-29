import {webImports} from './aspnet-imports';
import {serveCSharp} from './csharp';
import type {createSqliteBridge} from './sqlite-bridge';

declare const __DOTNET_WEB_URL__: string;

let database: Promise<ReturnType<typeof createSqliteBridge>> | undefined;

async function loadSqlite() {
    const [{default: initSqlJs}, {default: wasmUrl}, {createSqliteBridge}] = await Promise.all([
        import('sql.js'),
        import('sql.js/dist/sql-wasm-browser.wasm?url'),
        import('./sqlite-bridge'),
    ]);
    const sqlite = createSqliteBridge(await initSqlJs({locateFile: () => wasmUrl}));
    Object.assign(globalThis, {rdlearnSqlite: sqlite.bridge});
    return sqlite;
}

serveCSharp({
    url: __DOTNET_WEB_URL__,
    imports: webImports,
    web: true,
    // Most lessons need no database, so Entity Framework Core and SQLite arrive with the first program that names them.
    prepare: async (source, runtime) => {
        if (!/\bMicrosoft\.(?:EntityFrameworkCore|Data\.Sqlite)\b/.test(source)) return;
        database ??= Promise.all([loadSqlite(), runtime.addDatabase()]).then(([sqlite]) => sqlite);
        (await database).reset();
    },
});
