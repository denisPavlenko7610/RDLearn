import {languageIds} from '../../languages.ts';
import {
    isLessonSubjectId,
    isSubjectId,
    isTechnologyId,
    technologies,
    technologiesOf,
    type LessonSubjectId,
    type SubjectId,
} from '../../technologies.ts';

export interface Comparison {
    /** The language, framework or platform the lesson teaches and its code. */
    subject: LessonSubjectId;
    code: string;
    versions: Partial<Record<SubjectId, {code: string; note: string}>>;
}

/** Languages are compared with languages, a framework with the frameworks of its group, SQL and terminal commands with every language. */
export function comparableWith(subject: LessonSubjectId): SubjectId[] {
    const all: SubjectId[] = isTechnologyId(subject) ? technologiesOf(technologies[subject].group) : languageIds;
    return all.filter(id => id !== subject);
}

/**
 * ```` ```compare csharp ````: code in the lesson language, then `=== python` or `=== javascript typescript` parts
 * with the same code in other languages and a `>` note about the difference. `compare godot` does the same
 * for frameworks and platforms.
 */
export function parseCompare(subject: string | undefined, source: string): Comparison | null {
    if (!isLessonSubjectId(subject)) return null;
    const allowed = comparableWith(subject);
    const [code, ...parts] = source.replace(/\r\n/g, '\n').split(/^=== /m);
    const versions: Comparison['versions'] = {};
    for (const part of parts) {
        const [header, ...lines] = part.trimEnd().split('\n');
        const noteStart = lines.findIndex(line => line.startsWith('>'));
        if (noteStart < 0 || lines.slice(noteStart).some(line => !line.startsWith('>'))) return null;
        const version = {
            code: lines.slice(0, noteStart).join('\n').trim(),
            note: lines
                .slice(noteStart)
                .map(line => line.slice(1).trim())
                .join(' ')
                .trim(),
        };
        if (!version.code || !version.note) return null;
        for (const id of header.trim().split(/\s+/)) {
            if (!isSubjectId(id) || !allowed.includes(id) || versions[id]) return null;
            versions[id] = version;
        }
    }
    return code.trim() && parts.length > 0 ? {subject, code: code.trim(), versions} : null;
}

/** A learner who knows any of them must get the block, so authors cover all. */
export function findMissingVersions({subject, versions}: Comparison): SubjectId[] {
    return comparableWith(subject).filter(id => !versions[id]);
}
