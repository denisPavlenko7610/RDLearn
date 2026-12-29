import {parse} from '@babel/parser';
import {transform, type Transform} from 'sucrase';
import type {SourceFile} from './files.ts';
import {SourceError} from './source-error.ts';

export type Exports = Record<string, unknown>;

/** Sucrase transforms fast but forgives broken code, so the parser reads the file first. */
function checkSyntax({source, firstLine}: SourceFile, jsx: boolean) {
    try {
        parse(source, {sourceType: 'module', plugins: jsx ? ['typescript', 'jsx'] : ['typescript']});
    } catch (error) {
        const {message, loc} = error as Error & {loc?: {line: number}};
        throw new SourceError(message.replace(/\s*\(\d+:\d+\)$/, ''), loc && firstLine + loc.line);
    }
}

/** Turns TypeScript and `import` into a plain function body. Types are dropped, not checked. */
export function toScript(file: SourceFile, transforms: Transform[] = []): string {
    checkSyntax(file, transforms.includes('jsx'));
    return transform(file.source, {
        transforms: ['typescript', 'imports', ...transforms],
        jsxRuntime: 'automatic',
        production: true,
    }).code;
}

const baseName = (path: string) => path.replace(/^\.\//, '').replace(/\.\w+$/, '');

/** Runs the first file; the others run when something imports them. */
export function runFiles(
    files: readonly SourceFile[],
    compile: (file: SourceFile) => string,
    libraries: Readonly<Record<string, unknown>>,
): Exports {
    const loaded = new Map<string, Exports>();
    const load = (file: SourceFile): Exports => {
        const known = loaded.get(file.name);
        if (known) return known;
        const exports: Exports = {};
        loaded.set(file.name, exports);
        const require = (path: string): unknown => {
            if (Object.hasOwn(libraries, path)) return libraries[path];
            const found = files.find((other) => path.startsWith('./') && baseName(other.name) === baseName(path));
            if (!found) throw new SourceError(`Не найден файл или библиотека «${path}».`);
            return load(found);
        };
        new Function('require', 'exports', `"use strict";\n${compile(file)}`)(require, exports);
        return exports;
    };
    if (!files.length) throw new SourceError('Кода пока нет.');
    return load(files[0]);
}
