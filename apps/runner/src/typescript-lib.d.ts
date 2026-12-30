declare module 'virtual:typescript-lib' {
    export const lib: Record<string, string>;
    export const libName: string;
}

declare module 'virtual:node-kit' {
    const scripts: Record<string, () => Promise<{default: string}>>;
    export default scripts;
}
