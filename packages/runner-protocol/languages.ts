/**
 * Every language that the runner can execute. A new one needs an entry here, a worker in apps/runner/src/workers and its
 * highlighting in apps/web/src/practice/editor/CodeEditor.tsx. See Docs/93_RUNNER_ARCHITECTURE.md.
 */
export interface LanguageInfo {
    name: string;
    /** Short sign on the editor tab. */
    icon: string;
    fileName: string;
    /** The name with the version the learner writes for. */
    version: string;
    /** What really runs the code. */
    runtime: string;
    /** Highlighting in the editor when it differs from the language itself. */
    highlighting?: 'lua' | 'csharp' | 'pgsql' | 'python';
    /** The program is a server: a lesson and a test send requests to it. */
    isServer?: true;
    /** The call that reads a line of input; without it the playground has no input field. */
    readsInputWith?: string;
}

const languages = {
    csharp: {
        name: 'C#',
        icon: 'C#',
        fileName: 'Solution.cs',
        version: 'C# 15 · .NET 10',
        runtime: '.NET 10 · Roslyn · WASM',
        readsInputWith: 'Console.ReadLine()',
    },
    aspnet: {
        name: 'ASP.NET Core',
        icon: 'NET',
        fileName: 'Program.cs',
        version: 'ASP.NET Core 10 · C# 15',
        runtime: 'ASP.NET Core 10 · Roslyn · WASM',
        highlighting: 'csharp',
        isServer: true,
    },
    python: {
        name: 'Python',
        icon: 'Py',
        fileName: 'solution.py',
        version: 'Python',
        runtime: 'CPython · Pyodide · WASM',
        readsInputWith: 'input()',
    },
    fastapi: {
        name: 'FastAPI',
        icon: 'API',
        fileName: 'main.py',
        version: 'FastAPI 0.170 · Python',
        runtime: 'FastAPI · CPython · Pyodide',
        highlighting: 'python',
        isServer: true,
    },
    pandas: {
        name: 'pandas',
        icon: 'pd',
        fileName: 'analysis.py',
        version: 'pandas 3 · NumPy 2.6',
        runtime: 'pandas · NumPy · CPython · Pyodide',
        highlighting: 'python',
    },
    lua: {name: 'Lua', icon: 'Lua', fileName: 'solution.lua', version: 'Lua 5.4', runtime: 'Lua 5.4'},
    luau: {name: 'Luau', icon: 'Luau', fileName: 'solution.luau', version: 'Luau', runtime: 'Luau', highlighting: 'lua'},
    javascript: {
        name: 'JavaScript',
        icon: 'JS',
        fileName: 'solution.js',
        version: 'JavaScript',
        runtime: 'QuickJS · WASM',
    },
    typescript: {
        name: 'TypeScript',
        icon: 'TS',
        fileName: 'solution.ts',
        version: 'TypeScript 6',
        runtime: 'tsc 6.0 · QuickJS · WASM',
    },
    sql: {name: 'SQL', icon: 'SQL', fileName: 'solution.sql', version: 'SQL · SQLite', runtime: 'SQLite · WASM'},
    postgres: {
        name: 'PostgreSQL',
        icon: 'PG',
        fileName: 'solution.sql',
        version: 'PostgreSQL 19',
        runtime: 'PostgreSQL 19 · PGlite · WASM',
        highlighting: 'pgsql',
    },
    cpp: {
        name: 'C++',
        icon: 'C++',
        fileName: 'main.cpp',
        version: 'C++26',
        runtime: 'Clang 22 · WASM',
        readsInputWith: 'std::cin',
    },
    c: {
        name: 'C',
        icon: 'C',
        fileName: 'main.c',
        version: 'C23',
        runtime: 'Clang 22 · WASM',
        readsInputWith: 'scanf()',
    },
} as const satisfies Record<string, LanguageInfo>;

export type RunnerLanguage = keyof typeof languages;

export const runnerLanguages: Readonly<Record<RunnerLanguage, LanguageInfo>> = languages;

export function isRunnerLanguage(value: unknown): value is RunnerLanguage {
    return typeof value === 'string' && Object.hasOwn(languages, value);
}

export const isServerLanguage = (value: unknown): boolean => isRunnerLanguage(value) && !!runnerLanguages[value].isServer;
