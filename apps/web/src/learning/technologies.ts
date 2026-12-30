import {languages, isLanguageId, type LanguageId} from './languages.ts';

/** Kinds of frameworks and platforms: a lesson about one compares it with the others of the same group. */
export const technologyGroups = ['interface', 'server', 'games', 'mobile'] as const;
export type TechnologyGroup = (typeof technologyGroups)[number];

interface Technology {
    name: string;
    group: TechnologyGroup;
    /** Highlighting of its code; Dart borrows the closest grammar. */
    code: string;
}

/** Frameworks and platforms a learner may already know, see Docs/ADR-020-familiar-language.md. */
export const technologies = {
    react: {name: 'React', group: 'interface', code: 'tsx'},
    angular: {name: 'Angular', group: 'interface', code: 'typescript'},
    vue: {name: 'Vue', group: 'interface', code: 'xml'},
    aspnet: {name: 'ASP.NET Core', group: 'server', code: 'csharp'},
    express: {name: 'Express (Node.js)', group: 'server', code: 'javascript'},
    fastapi: {name: 'FastAPI', group: 'server', code: 'python'},
    django: {name: 'Django', group: 'server', code: 'python'},
    spring: {name: 'Spring', group: 'server', code: 'java'},
    unity: {name: 'Unity', group: 'games', code: 'csharp'},
    unreal: {name: 'Unreal Engine', group: 'games', code: 'cpp'},
    godot: {name: 'Godot', group: 'games', code: 'gdscript'},
    roblox: {name: 'Roblox', group: 'games', code: 'lua'},
    android: {name: 'Android', group: 'mobile', code: 'kotlin'},
    ios: {name: 'iOS', group: 'mobile', code: 'swift'},
    maui: {name: '.NET MAUI', group: 'mobile', code: 'csharp'},
    flutter: {name: 'Flutter', group: 'mobile', code: 'java'},
} as const satisfies Record<string, Technology>;

export type TechnologyId = keyof typeof technologies;
export const technologyIds = Object.keys(technologies) as TechnologyId[];

export function isTechnologyId(value: unknown): value is TechnologyId {
    return typeof value === 'string' && Object.hasOwn(technologies, value);
}

export function technologiesOf(group: TechnologyGroup): TechnologyId[] {
    return technologyIds.filter(id => technologies[id].group === group);
}

/** Everything a lesson can be compared with. */
export type SubjectId = LanguageId | TechnologyId;

export function isSubjectId(value: unknown): value is SubjectId {
    return isLanguageId(value) || isTechnologyId(value);
}

/** Languages with courses that are never asked about on `/start`: knowing them does not help to read other code. */
const taughtOnly = {sql: 'SQL', shell: 'curl'} as const;
export type LessonSubjectId = SubjectId | keyof typeof taughtOnly;

function isTaughtOnly(value: unknown): value is keyof typeof taughtOnly {
    return typeof value === 'string' && Object.hasOwn(taughtOnly, value);
}

export function isLessonSubjectId(value: unknown): value is LessonSubjectId {
    return isSubjectId(value) || isTaughtOnly(value);
}

export function subjectName(id: LessonSubjectId): string {
    if (isTaughtOnly(id)) return taughtOnly[id];
    return isTechnologyId(id) ? technologies[id].name : languages[id].name;
}

export function subjectCode(id: LessonSubjectId): string {
    return isTechnologyId(id) ? technologies[id].code : id;
}
