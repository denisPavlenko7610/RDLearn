import {compileArguments, linkArguments} from '../../../../packages/cpp-kit/arguments.ts';
import type {Tree} from '../../../../packages/cpp-kit/resources.ts';
import {engineMemory, engineObject} from '../../../../packages/unreal-kit/files.ts';
import {readParents, runHeaderTool, type HeaderError, type Parents} from '../../../../packages/unreal-kit/header-tool.ts';
import type {SourceFile} from './source-files.ts';

/** A program for the teaching model of Unreal Engine, ready for the compiler. */
export interface UnrealUnit {
    errors: HeaderError[];
    disk: Tree;
    compile: string[];
    link: (object: string, output: string) => string[];
}

const encode = (text: string) => new TextEncoder().encode(text);

export function usesUnreal(source: string): boolean {
    return /^[ \t]*#[ \t]*include[ \t]*"(?:CoreMinimal\.h|\w+\.generated\.h)"/m.test(source);
}

let parents: Parents | undefined;

function readEngineParents(engine: Tree): Parents {
    const headers = Object.values(engine.unreal as Tree).filter(file => file instanceof Uint8Array);
    return readParents(headers.map(file => new TextDecoder().decode(file)).join('\n'));
}

/** All .cpp files are built as one, like the engine does it by default. */
export function prepareUnreal(files: SourceFile[], engine: Tree, name: string): UnrealUnit {
    parents ??= readEngineParents(engine);
    const {headers, code, errors} = runHeaderTool(files, parents);
    const all = files.filter(file => file.name.endsWith('.cpp')).map(file => `#include "${file.name}"\n`);
    const disk: Tree = {
        ...engine,
        ...Object.fromEntries(files.map(({name, text}) => [name, encode(text)])),
        ...Object.fromEntries(Object.entries(headers).map(([header, text]) => [header, encode(text)])),
        [name]: encode(all.join('') + code),
    };
    return {
        errors,
        disk,
        compile: [
            ...compileArguments('cpp'),
            ...['-I', '.', '-internal-isystem', 'unreal', '-include-pch', engineMemory, '-Wno-unused-parameter'],
        ],
        link: (object, output) => linkArguments([object, engineObject], output),
    };
}

