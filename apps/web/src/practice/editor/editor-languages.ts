import type {Extension} from '@codemirror/state';

/** `$"{name}: {count}"` with everything inside it: the ready-made C# colors do not know such strings. */
const interpolated = /\$@?"(?:[^"\\{]|\\.|\{\{|\{(?:[^{}"]|"[^"]*")*\})*"/;

/** Colors of the code. Every language is its own small file, so a page loads only the one it shows. */
const languages: Record<string, () => Promise<Extension>> = {
    csharp: async () => {
        const [{StreamLanguage}, {csharp}] = await Promise.all([
            import('@codemirror/language'),
            import('@codemirror/legacy-modes/mode/clike'),
        ]);
        return StreamLanguage.define({
            ...csharp,
            token: (stream, state) => (stream.match(interpolated) ? 'string' : csharp.token(stream, state)),
        });
    },
    lua: async () => {
        const [{StreamLanguage}, {lua}] = await Promise.all([
            import('@codemirror/language'),
            import('@codemirror/legacy-modes/mode/lua'),
        ]);
        return StreamLanguage.define(lua);
    },
    cpp: async () => (await import('@codemirror/lang-cpp')).cpp(),
    c: async () => (await import('@codemirror/lang-cpp')).cpp(),
    python: async () => (await import('@codemirror/lang-python')).python(),
    javascript: async () => (await import('@codemirror/lang-javascript')).javascript({jsx: true}),
    typescript: async () => (await import('@codemirror/lang-javascript')).javascript({jsx: true, typescript: true}),
    html: async () => (await import('@codemirror/lang-html')).html(),
    sql: async () => {
        const {sql, SQLite} = await import('@codemirror/lang-sql');
        return sql({dialect: SQLite});
    },
    pgsql: async () => {
        const {sql, PostgreSQL} = await import('@codemirror/lang-sql');
        return sql({dialect: PostgreSQL});
    },
};

/** Without its colors the code is still code: an unknown language or a lost connection changes nothing else. */
export async function loadLanguage(name: string): Promise<Extension> {
    try {
        return (await languages[name]?.()) ?? [];
    } catch {
        return [];
    }
}
