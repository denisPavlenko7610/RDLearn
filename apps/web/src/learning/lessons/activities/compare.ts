import {isLanguageId, languageIds, type LanguageId} from '../../languages.ts';

export interface Comparison {
    /** The language the lesson teaches and its code. */
    language: LanguageId;
    code: string;
    versions: Partial<Record<LanguageId, {code: string; note: string}>>;
}

/**
 * ```` ```compare csharp ````: code in the lesson language, then `=== python` or `=== javascript typescript` parts
 * with the same code in other languages and a `>` note about the difference.
 */
export function parseCompare(language: string | undefined, source: string): Comparison | null {
    if (!isLanguageId(language)) return null;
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
            if (!isLanguageId(id) || id === language || versions[id]) return null;
            versions[id] = version;
        }
    }
    return code.trim() && parts.length > 0 ? {language, code: code.trim(), versions} : null;
}

/** A learner of any listed language must get the block, so authors cover all of them. */
export function findMissingLanguages({language, versions}: Comparison): LanguageId[] {
    return languageIds.filter(id => id !== language && !versions[id]);
}
