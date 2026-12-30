import type {SourceFile} from './files.ts';

/** `// server.ts` or `<!-- server.js -->` starts the file that answers the requests of the page. */
export const isServerFile = ({name}: SourceFile) => /^server\.[jt]s$/.test(name);
