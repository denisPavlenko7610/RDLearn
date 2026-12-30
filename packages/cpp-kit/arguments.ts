/** What the lessons call the language, and what the compiler is told about it. */
export const dialects = {cpp: 'c++26', c: 'c23'} as const;
export type Dialect = keyof typeof dialects;

/** The headers that come ready. The learner still has to include them: see missing-include.ts. */
export const readyHeaders =
    'algorithm any array atomic bitset cassert cctype chrono cmath compare concepts cstdint cstdio cstdlib cstring deque exception expected format fstream functional initializer_list iomanip iostream iterator limits list map memory mutex numbers numeric optional print queue random ranges set span sstream stack stdexcept string string_view thread tuple type_traits typeinfo unordered_map unordered_set utility variant vector'.split(
        ' ',
    );

const target = [
    ['-triple', 'wasm32-unknown-wasip1'],
    ['-target-cpu', 'generic'],
    ['-target-feature', '+exception-handling'],
    ['-target-feature', '+multivalue'],
    ['-target-feature', '+reference-types'],
    ['-mrelocation-model', 'static'],
    ['-mllvm', '-wasm-enable-eh'],
    ['-exception-model=wasm'],
    ['-mframe-pointer=none', '-mconstructor-aliases', '-ffp-contract=on', '-fno-rounding-math', '-fvisibility=hidden'],
].flat();

/** Undefined behavior ends the program with a message instead of a random answer. */
const sharedChecks =
    'array-bounds,bool,enum,float-cast-overflow,integer-divide-by-zero,null,return,shift-base,shift-exponent,signed-integer-overflow,unreachable';
const checks: Record<Dialect, string> = {
    cpp: sharedChecks,
    c: `${sharedChecks},alignment,pointer-overflow,vla-bound`,
};

/** Every check costs time, and the library is checked by its own means: only the learner's code gets them. */
export const uncheckedFile = '/usr/unchecked.txt';
export const uncheckedCode = ['/usr/include/*', 'unreal/*', '*/unreal/*'].map(path => `src:${path}\n`).join('');

/** Arguments of the compiler itself, not of its driver: a call of the driver would start the program twice. */
export function compileArguments(dialect: Dialect, {checked = true}: {checked?: boolean} = {}): string[] {
    const isCpp = dialect === 'cpp';
    return [
        isCpp ? 'clang++' : 'clang',
        '-cc1',
        ...target,
        '-O0',
        '-disable-free',
        '-clear-ast-before-backend',
        '-resource-dir',
        '/usr',
        '-isysroot',
        '/usr',
        ...(isCpp ? ['-internal-isystem', '/usr/include/c++/v1'] : []),
        ...['/usr/include', '/usr/include/wasm32-wasip1'].flatMap(directory => ['-internal-isystem', directory]),
        `-std=${dialects[dialect]}`,
        ...(isCpp ? ['-fdeprecated-macro', '-fcxx-exceptions', '-fexceptions', '-fskip-odr-check-in-gmf'] : []),
        '-ferror-limit',
        '19',
        ...[
            '_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_DEBUG',
            '_WASI_EMULATED_PROCESS_CLOCKS',
            '_WASI_EMULATED_SIGNAL',
        ].flatMap(name => ['-D', name]),
        ...(checked ? [`-fsanitize=${checks[dialect]}`, `-fsanitize-ignorelist=${uncheckedFile}`] : []),
    ];
}

const stackSize = 4 * 1024 * 1024;

export function linkArguments(objects: string[], output: string): string[] {
    const library = '/usr/lib';
    return [
        'wasm-ld',
        '-m',
        'wasm32',
        '--stack-first',
        '-z',
        `stack-size=${stackSize}`,
        '--wrap=exit',
        '--wrap=__main_void',
        '--max-memory=268435456',
        `${library}/crt1-command.o`,
        ...objects,
        ...[
            'program.o',
            'memory.o',
            'undefined.o',
            'format.o',
            'libcxx.a',
            'libwasi-emulated-process-clocks.a',
            'libwasi-emulated-signal.a',
            'libc.a',
            'libclang_rt.builtins.a',
        ].map(name => `${library}/${name}`),
        '-o',
        output,
    ];
}
