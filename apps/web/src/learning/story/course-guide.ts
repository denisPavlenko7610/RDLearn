import type {CompanionName} from './companion-talk';

const guides = new Map<string, CompanionName>([
    ['python-basics', 'vera'],
    ['ai-agents', 'mark'],
    ['llm-engineering', 'mark'],
]);

export function courseGuide(courseId?: string): CompanionName | undefined {
    return courseId ? guides.get(courseId) : undefined;
}

export function isCourseGuide(name: CompanionName): boolean {
    return [...guides.values()].includes(name);
}
