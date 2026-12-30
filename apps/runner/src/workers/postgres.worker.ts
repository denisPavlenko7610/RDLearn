import {PGlite} from '@electric-sql/pglite';
import {createPostgres} from './postgres.ts';
import {startScriptWorker} from './script-worker.ts';

const startServer = () => PGlite.create();

startScriptWorker(
    'PostgreSQL',
    startServer().then(server => createPostgres(server, startServer)),
);
