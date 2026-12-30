import {startServer} from './postgres-server.ts';
import {createPostgres} from './postgres.ts';
import {startScriptWorker} from './script-worker.ts';

startScriptWorker(
    'PostgreSQL',
    startServer().then(server => createPostgres(server, startServer)),
);
