/** What the lessons call the language, and what the compiler is told about it. */
export const dialects = {cpp: 'c++26', c: 'c23'} as const;
export type Dialect = keyof typeof dialects;

/** The headers that come ready. The learner still has to include them: see missing-include.ts. */
export const readyHeaders =
    'algorithm any array atomic barrier bitset cassert cctype chrono cmath compare concepts condition_variable cstdint cstdio cstdlib cstring deque exception expected format fstream functional future initializer_list iomanip iostream iterator latch limits list map memory mutex numbers numeric optional print queue random ranges semaphore set shared_mutex span sstream stack stdexcept stop_token string string_view thread tuple type_traits typeinfo unordered_map unordered_set utility variant vector'.split(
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
const containers =
    '__hash_table __tree __vector/* deque forward_list list map optional string unordered_map vector'.split(' ');
export const uncheckedCode = [
    ...['/usr/include/*', 'unreal/*', '*/unreal/*'].map(path => `src:${path}`),
    // Two threads that change one container race inside its code.
    '[thread]',
    ...containers.map(name => `src:/usr/include/c++/v1/${name}=sanitize`),
    '',
].join('\n');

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

export const usesThreads = (source: string): boolean =>
    /^\s*#\s*include\s*<(?:thread|future|pthread\.h)>/m.test(source);

/** Every access to memory calls runtime/threads.cpp, which finds data races. */
export const threadArguments = [
    '-fsanitize=thread',
    // Static variables of functions get the guard that they have with real threads.
    ...['-target-feature', '+atomics'],
    // The ready headers were compiled without the sanitizer; it changes only the code that is made from them.
    '-fno-validate-pch',
    // Calls of the sanitizer inside `catch` lack a mark that the compiler wants; without this it cuts them out.
    ...['-disable-cleanups', '-tsan-handle-cxx-exceptions=0', '-tsan-instrument-func-entry-exit=0'].flatMap(option => [
        '-mllvm',
        option,
    ]),
];

/** The mangled name of the function that does the work of std::call_once. */
const callOnce = '_ZNSt3__211__call_onceERVmPvPFvS2_E';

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
        '--wrap=__cxa_guard_release',
        `--wrap=${callOnce}`,
        '--max-memory=268435456',
        `${library}/crt1-command.o`,
        ...objects,
        ...[
            'program.o',
            'threads.o',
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
