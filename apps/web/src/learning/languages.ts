/**
 * Languages a learner may already know. Lesson comparisons are written for each of them, see Docs/13_CONTENT_FORMAT.md.
 * `sample` prints the same word everywhere, so any two samples can stand side by side.
 */
export const languages = {
    python: {name: 'Python', short: 'Py', sample: 'print("Hi")'},
    javascript: {name: 'JavaScript', short: 'JS', sample: 'console.log("Hi");'},
    typescript: {name: 'TypeScript', short: 'TS', sample: 'console.log("Hi");'},
    java: {name: 'Java', short: 'Jv', sample: 'System.out.println("Hi");'},
    csharp: {name: 'C#', short: 'C#', sample: 'Console.WriteLine("Hi");'},
    cpp: {name: 'C++', short: 'C++', sample: 'std::cout << "Hi";'},
    c: {name: 'C', short: 'C', sample: 'printf("Hi");'},
    php: {name: 'PHP', short: 'PHP', sample: 'echo "Hi";'},
    go: {name: 'Go', short: 'Go', sample: 'fmt.Println("Hi")'},
    kotlin: {name: 'Kotlin', short: 'Kt', sample: 'println("Hi")'},
    swift: {name: 'Swift', short: 'Sw', sample: 'print("Hi")'},
    rust: {name: 'Rust', short: 'Rs', sample: 'println!("Hi");'},
} as const;

export type LanguageId = keyof typeof languages;
export const languageIds = Object.keys(languages) as LanguageId[];

/** Where a language is met most often: twelve names in one heap are hard to scan. */
export const languageGroups = {
    web: ['python', 'javascript', 'typescript', 'php'],
    apps: ['java', 'csharp', 'kotlin', 'swift'],
    systems: ['c', 'cpp', 'go', 'rust'],
} as const satisfies Record<string, readonly LanguageId[]>;

export function isLanguageId(value: unknown): value is LanguageId {
    return typeof value === 'string' && Object.hasOwn(languages, value);
}
