export interface Diagnostic {
    id: string;
    message: string;
    location: {start: number; end: number};
    severity: 'Error' | 'Warning' | 'Info' | 'Hidden';
}

export type RunResult =
    | {success: true; stdOut: string; stdErr: string; diagnostics: []}
    | {success: false; stdOut: null; stdErr: null; diagnostics: Diagnostic[]};

interface Exports {
    Runner: {
        Diagnose(source: string): string;
        Run(source: string, requests: string): Promise<string>;
        AddDatabase(): void;
    };
}

/** Roslyn and .NET from src/RDLearn.Runner.Wasm; the files are served from the runner's own origin. */
export async function loadDotnet(url: string) {
    // .NET sets this itself only while the worker has no onmessage handler; without it the start never ends.
    Object.assign(globalThis, {dotnetSidecar: true});
    const {dotnet} = await import(/* @vite-ignore */ new URL(`${url}dotnet.js`, self.location.origin).href);
    const {getAssemblyExports, getConfig, runMain, INTERNAL} = await dotnet.create();
    await runMain();
    const {Runner}: Exports = await getAssemblyExports(getConfig().mainAssemblyName);
    return {
        /** Downloads Entity Framework Core; only the edition for ASP.NET Core has it. */
        addDatabase: async () => {
            const files: {name: string}[] = getConfig().resources.lazyAssembly;
            await Promise.all(files.map(({name}) => INTERNAL.loadLazyAssembly(name)));
            Runner.AddDatabase();
        },
        createCompilationAsync: async (source: string) => ({
            getDiagnosticsAsync: async () => (JSON.parse(Runner.Diagnose(source)) as {diagnostics: Diagnostic[]}).diagnostics,
            run: async (requests: string) => JSON.parse(await Runner.Run(source, requests)) as RunResult,
        }),
    };
}
