import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, resolve} from 'node:path';

/** Declarations of the standard library of ECMAScript, without the browser: the runner has no page. */
export const typeScriptLibName = 'lib.es2025.d.ts';

/** Reads the file and everything that it references, so that the worker gets nothing else. */
export function readTypeScriptLib(): Record<string, string> {
    const directory = dirname(createRequire(import.meta.url).resolve('typescript-browser'));
    const files: Record<string, string> = {};
    const pending = [typeScriptLibName];
    for (let name = pending.pop(); name; name = pending.pop()) {
        if (files[name]) continue;
        const text = readFileSync(resolve(directory, name), 'utf8');
        for (const [, reference] of text.matchAll(/<reference lib="([^"]+)"/g)) pending.push(`lib.${reference}.d.ts`);
        // Comments with examples are half of the size, and nobody reads them here.
        files[name] = text.replace(/\/\*[\s\S]*?\*\//g, '');
    }
    return files;
}
