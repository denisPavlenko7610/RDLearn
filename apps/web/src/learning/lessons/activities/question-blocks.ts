/** Lesson blocks that come back for review. The content tools read them too, so nothing here needs a browser. */

const questionIdPattern = /^[a-z]+-q-\d{3,}$/;

const questionBlock = /^```(quiz|predict|fill|ask)(?:[ \t]+([^\n]*))?\n([\s\S]*?)^```[ \t]*$/gm;

export interface QuestionBlock {
    /** Permanent ID after the block name, as in ```` ```quiz cs-q-001 ````; undefined when it is missing or wrong. */
    id: string | undefined;
    kind: 'quiz' | 'predict' | 'fill' | 'ask';
    source: string;
}

export function readQuestionBlocks(markdown: string): QuestionBlock[] {
    return [...markdown.replace(/\r\n/g, '\n').matchAll(questionBlock)].map(([, kind, info = '', source]) => ({
        id: questionIdPattern.test(info.trim()) ? info.trim() : undefined,
        kind: kind as QuestionBlock['kind'],
        source,
    }));
}

export function readQuestionIds(markdown: string): string[] {
    return readQuestionBlocks(markdown).flatMap(({id}) => id ?? []);
}
