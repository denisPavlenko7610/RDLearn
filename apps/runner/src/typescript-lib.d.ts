declare module 'virtual:typescript-lib' {
    export const lib: Record<string, string>;
    export const libName: string;
}

declare module 'virtual:node-kit' {
    const scripts: Record<string, () => Promise<{default: string}>>;
    export default scripts;
}

declare module 'virtual:clang' {
    export const resources: import('../../../packages/cpp-kit/clang.ts').ClangModule['resources'];
    export const runLLVM: import('../../../packages/cpp-kit/clang.ts').ClangModule['runLLVM'];
    export const Exit: import('../../../packages/cpp-kit/clang.ts').ClangModule['Exit'];
}
