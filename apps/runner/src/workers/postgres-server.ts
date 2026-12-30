import {PGlite} from '@electric-sql/pglite';
import {vector} from '@electric-sql/pglite-pgvector';

/** A new empty database. `CREATE EXTENSION vector` turns on the search by meaning. */
export const startServer = () => PGlite.create({extensions: {vector}}) as Promise<PGlite>;
