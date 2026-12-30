import type {ScriptError} from './script-worker.ts';

/** Which header a name of the library belongs to; several when any of them is enough. */
const headers: Record<string, string> = {
    'cout cerr clog cin': 'iostream',
    endl: 'iostream ostream',
    'print println': 'print',
    string: 'string iostream sstream fstream',
    'to_string stoi stol stoll stod stof getline': 'string',
    string_view: 'string_view string',
    vector: 'vector',
    array: 'array',
    map: 'map',
    multimap: 'map',
    'set multiset': 'set',
    unordered_map: 'unordered_map',
    unordered_set: 'unordered_set',
    deque: 'deque',
    list: 'list',
    stack: 'stack',
    'queue priority_queue': 'queue',
    span: 'span',
    bitset: 'bitset',
    'optional nullopt make_optional': 'optional',
    'variant get_if holds_alternative monostate': 'variant',
    any_cast: 'any',
    'expected unexpected': 'expected',
    tuple: 'tuple',
    'tie make_tuple': 'tuple',
    'unique_ptr shared_ptr weak_ptr make_unique make_shared': 'memory',
    'sort stable_sort partial_sort nth_element find_if find_if_not count_if all_of any_of none_of for_each transform copy_if remove_if replace_if unique reverse rotate shuffle max_element min_element minmax_element clamp binary_search lower_bound upper_bound equal_range partition is_sorted next_permutation':
        'algorithm',
    'accumulate iota reduce partial_sum inner_product gcd lcm midpoint': 'numeric',
    'function bind plus multiplies less greater invoke reference_wrapper ref cref': 'functional',
    'runtime_error logic_error invalid_argument out_of_range domain_error length_error overflow_error': 'stdexcept',
    'stringstream istringstream ostringstream': 'sstream',
    'ifstream ofstream fstream': 'fstream',
    'setw setprecision setfill put_time get_time': 'iomanip',
    hash: 'functional string unordered_map unordered_set string_view memory optional',
    'thread jthread this_thread': 'thread',
    'condition_variable condition_variable_any cv_status': 'condition_variable',
    'future shared_future promise async launch packaged_task': 'future',
    'stop_token stop_source stop_callback': 'stop_token thread',
    'counting_semaphore binary_semaphore': 'semaphore',
    latch: 'latch',
    barrier: 'barrier',
    'shared_mutex shared_lock': 'shared_mutex',
    'mutex lock_guard scoped_lock unique_lock once_flag call_once': 'mutex',
    'atomic atomic_flag': 'atomic',
    'mt19937 random_device uniform_int_distribution uniform_real_distribution normal_distribution bernoulli_distribution':
        'random',
    'sqrt pow hypot sin cos tan atan2 ceil floor round lround fabs fmod log exp cbrt lerp': 'cmath',
    numeric_limits: 'limits',
    'int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t': 'cstdint',
    'integral floating_point same_as convertible_to derived_from totally_ordered regular invocable equality_comparable':
        'concepts',
    'is_same_v is_integral_v is_floating_point_v is_base_of_v enable_if_t remove_reference_t decay_t conditional_t is_same is_trivially_copyable_v is_nothrow_move_constructible_v':
        'type_traits',
    format: 'format print',
    'strong_ordering weak_ordering partial_ordering': 'compare',
    'memcpy memset strlen strcmp strcpy': 'cstring',
};
const chrono = /\bstd::(?:chrono|this_thread::sleep_for)\b/;
const byName = new Map(
    Object.entries(headers).flatMap(([names, list]) => names.split(' ').map(name => [name, list.split(' ')] as const)),
);

/** Comments and texts keep their length but lose their words. */
export function hideTexts(source: string): string {
    return source.replace(/\/\/.*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, text =>
        text.replace(/[^\n]/g, ' '),
    );
}

/**
 * The common headers are already in memory, so the compiler would accept a program without their #include.
 * In a terminal the same program would not build, and the learner has to see this here.
 */
export function findMissingInclude(source: string): ScriptError | undefined {
    const code = hideTexts(source);
    const included = new Set([...code.matchAll(/^[ \t]*#[ \t]*include[ \t]*<([^>]+)>/gm)].map(([, name]) => name));
    // The names of the learner's own headers may bring anything.
    if (/^[ \t]*#[ \t]*include[ \t]*$/m.test(code) || /^[ \t]*(?:import|#[ \t]*include[ \t]*<bits)/m.test(code))
        return undefined;
    const report = (index: number, name: string, header: string): ScriptError => {
        const before = code.slice(0, index).split('\n');
        return {
            id: 'include',
            line: before.length,
            column: before[before.length - 1].length + 1,
            message: `Компилятор не знает имени ${name}. Добавь в начало файла #include <${header}>.`,
        };
    };
    for (const match of code.matchAll(/\bstd::(?:ranges::)?(\w+)/g)) {
        const list = byName.get(match[1]);
        if (list && !list.some(header => included.has(header))) return report(match.index, match[0], list[0]);
    }
    const time = chrono.exec(code);
    const timeHeader = time?.[0].includes('sleep') ? 'thread' : 'chrono';
    if (time && !included.has('chrono') && !included.has(timeHeader)) return report(time.index, time[0], timeHeader);
    const assertion = /\bassert\s*\(/.exec(code);
    if (assertion && !included.has('cassert') && !included.has('assert.h'))
        return report(assertion.index, 'assert', 'cassert');
    return undefined;
}
