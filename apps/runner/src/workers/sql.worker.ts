import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';
import {startScriptWorker} from './script-worker.ts';
import {createSql} from './sqlite.ts';

startScriptWorker('SQL', initSqlJs({locateFile: () => wasmUrl}).then(createSql));
