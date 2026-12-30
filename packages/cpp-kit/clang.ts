import type {Tree} from './resources.ts';

/** `@yowasp/clang` after the changes of toolkit.ts: it takes its files from the caller. */
export interface ClangModule {
    /** The caller fills it before the first run. */
    resources: {modules?: Record<string, WebAssembly.Module>; usr?: Tree};
    runLLVM(args: string[] | null, files?: Tree, options?: RunOptions): Promise<Tree> | Tree | undefined;
    /** Thrown when a tool ends with an error. */
    Exit: new (code?: number) => Error & {code: number; files: Tree};
}

export interface Compiler {
    clang: ClangModule;
    /** The headers in the memory form; in the browser they arrive later, and a build works without them. */
    readyHeaders: () => Tree | undefined;
}

interface RunOptions {
    stdout?: (bytes: Uint8Array | null) => void;
    stderr?: (bytes: Uint8Array | null) => void;
    decodeASCII?: boolean;
    synchronously?: boolean;
    fetchProgress?: () => void;
}

export interface ToolRun {
    files?: Tree;
    /** What the tool printed. */
    log: string;
}

/** One run of the compiler, the linker or the archiver; without `files` it failed. */
export async function runTool({runLLVM, Exit}: ClangModule, args: string[], files: Tree): Promise<ToolRun> {
    const decoder = new TextDecoder();
    let log = '';
    const print = (bytes: Uint8Array | null) => {
        if (bytes) log += decoder.decode(bytes, {stream: true});
    };
    const options = {stdout: print, stderr: print, decodeASCII: false, fetchProgress() {}};
    try {
        return {files: await runLLVM(args, files, options), log};
    } catch (error) {
        if (error instanceof Exit) return {log};
        throw error;
    }
}
