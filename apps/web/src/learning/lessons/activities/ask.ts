import {companionNames, type CompanionName} from '../../story/companion-talk.ts';

export const askLevels = ['intern', 'junior', 'middle', 'senior'] as const;
export type AskLevel = (typeof askLevels)[number];

export interface Ask {
    level: AskLevel;
    /** Who asks at this interview. */
    speaker?: CompanionName;
    question: string;
    /** A strong answer as it sounds aloud. */
    answer: string[];
    /** What the interviewer wants to hear. */
    points: string[];
    /** What spoils the answer. */
    mistakes: string[];
    next: {question: string; answer: string}[];
    code?: {language: string; source: string};
}

/**
 * ```` ```ask ````: `level | speaker`, the question, `---`, a strong answer, then `+ ` points it needs, `- ` mistakes,
 * `? next question => answer` and, after `--- python`, a short piece of code.
 */
export function parseAsk(source: string): Ask | null {
    const [head, body, ...codeParts] = source.replace(/\r\n/g, '\n').split(/^---(?: |$)/m);
    if (!body || codeParts.length > 1) return null;
    const [first, ...questionLines] = head.trim().split('\n');
    const [levelName, speakerName] = first.split('|').map(part => part.trim());
    const level = askLevels.find(name => name === levelName);
    const speaker = companionNames.find(name => name === speakerName);
    if (!level || (speakerName && !speaker)) return null;

    const lines = body.trim().split('\n');
    const pick = (mark: string) => lines.filter(line => line.startsWith(mark)).map(line => line.slice(2).trim());
    const answer = lines
        .filter(line => !/^[+?-] /.test(line))
        .join('\n')
        .split(/\n{2,}/)
        .map(paragraph => paragraph.trim().replaceAll('\n', ' '))
        .filter(Boolean);
    const next = pick('? ').map(line => {
        const [question, text] = line.split(' => ');
        return {question: question.trim(), answer: text?.trim() ?? ''};
    });
    const ask: Ask = {
        level,
        speaker,
        question: questionLines.join(' ').trim(),
        answer,
        points: pick('+ '),
        mistakes: pick('- '),
        next,
    };
    if (!ask.question || answer.length === 0 || ask.points.length < 2 || next.some(item => !item.answer)) return null;
    if (codeParts.length === 0) return ask;
    const [, language, code] = /^(\S+)\n([\s\S]+)$/.exec(codeParts[0]) ?? [];
    return code?.trim() ? {...ask, code: {language, source: code.trimEnd()}} : null;
}
