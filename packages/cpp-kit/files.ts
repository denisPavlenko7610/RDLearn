import type {Tree} from './resources.ts';

/** The names end in .bin: a server must not unpack or label them. All are gzip. */
export const toolkitFiles = {
    /** The compiler, the linker and the archiver in one module. */
    compiler: 'compiler.bin',
    /** The headers, the libraries and the small modules of the compiler. */
    system: 'system.bin',
    /** The headers as the compiler remembers them: a build takes one second with this file and four without it. */
    headers: 'headers.bin',
} as const;

/** What system.bin holds. */
export type SystemFiles = {usr: Tree; modules: Record<string, Uint8Array<ArrayBuffer>>};

export const compilerModule = 'llvm.core.wasm';
