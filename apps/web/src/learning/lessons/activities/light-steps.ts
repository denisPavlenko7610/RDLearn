/** Parsers of the light lesson steps: fenced `predict`, `order`, `fill`, `bug`, `pairs` and `talk` blocks. See Docs/12_EXERCISES.md. */

import {companionNames, type CompanionName} from '../../story/companion-talk.ts';

export interface Predict {
    question: string;
    code: string;
    /** Expected output without trailing spaces and empty lines at the end. */
    answer: string;
    explanation: string;
}

export interface Order {
    question: string;
    /** Lines in the correct order. */
    lines: string[];
    explanation: string;
}

export interface Fill {
    question: string;
    /** Code around the blank. */
    before: string;
    after: string;
    /** Words to choose from; the first one is correct. */
    options: string[];
    explanation: string;
}

export interface Bug {
    question: string;
    lines: string[];
    /** Index of the line with the mistake. */
    bug: number;
    explanation: string;
}

export interface Pairs {
    question: string;
    /** Each example belongs to the concept beside it. */
    pairs: {concept: string; example: string}[];
    explanation: string;
}

export interface Talk {
    speaker: CompanionName;
    line: string;
    /** No answer is wrong; each one has its own reaction. */
    options: {answer: string; reaction: string}[];
}

/** Question, 3–5 lines `concept = example`, `>` explanation. */
export function parsePairs(source: string): Pairs | null {
    const question: string[] = [];
    const pairs: Pairs['pairs'] = [];
    const explanation: string[] = [];
    for (const line of source.split(/\r?\n/)) {
        // The first " = " splits the line, so the example may be an assignment.
        const pair = line.match(/^(?!>)(.*?\S) = (.*\S)\s*$/);
        if (line.startsWith('>')) explanation.push(line.slice(1).trim());
        else if (pair) {
            if (explanation.length > 0) return null;
            pairs.push({concept: pair[1].trim(), example: pair[2].trim()});
        } else if (line.trim()) {
            // Other steps separate the question with "---"; here it would become a part of the question.
            if (pairs.length > 0 || line.trim() === '---') return null;
            question.push(line.trim());
        }
    }

    const explained = explanation.join(' ').trim();
    const different = (values: string[]) => new Set(values).size === values.length;
    if (question.length === 0 || pairs.length < 3 || pairs.length > 5 || !explained) return null;
    if (!different(pairs.map(pair => pair.concept)) || !different(pairs.map(pair => pair.example))) return null;
    return {question: question.join(' '), pairs, explanation: explained};
}

/** `speaker: name`, the line of the character, then at least two `- answer => reaction`. */
export function parseTalk(source: string): Talk | null {
    const [first = '', ...rest] = source.trim().split(/\r?\n/);
    const speaker = companionNames.find(name => first.trim() === `speaker: ${name}`);
    const line: string[] = [];
    const options: Talk['options'] = [];
    for (const text of rest) {
        if (!text.trim()) continue;
        const option = text.match(/^- (.*?\S) => (.*\S)\s*$/);
        if (option) options.push({answer: option[1].trim(), reaction: option[2].trim()});
        else if (options.length > 0 || text.startsWith('- ')) return null;
        else line.push(text.trim());
    }

    if (!speaker || line.length === 0 || options.length < 2) return null;
    if (new Set(options.map(option => option.answer)).size !== options.length) return null;
    return {speaker, line: line.join(' '), options};
}

/** Question, `---`, code, `>` explanation: the frame shared by `fill` and `bug`. */
function parseCodeStep(source: string): {question: string; code: string; explanation: string} | null {
    const lines = source.split(/\r?\n/);
    const separator = lines.findIndex(line => line.trim() === '---');
    const explanationStart = lines.findIndex((line, index) => index > separator && line.startsWith('>'));
    if (separator < 0 || explanationStart < 0) return null;

    const tail = lines.slice(explanationStart);
    if (tail.some(line => line.trim() && !line.startsWith('>'))) return null;

    const question = lines.slice(0, separator).join(' ').trim();
    const code = lines
        .slice(separator + 1, explanationStart)
        .join('\n')
        .trimEnd();
    const explanation = tail
        .map(line => line.slice(1).trim())
        .join(' ')
        .trim();
    return question && code && explanation ? {question, code, explanation} : null;
}

/** The code has one blank `[[correct|other|other]]`. */
export function parseFill(source: string): Fill | null {
    const step = parseCodeStep(source);
    // The lookahead keeps an index inside the blank whole: `[[values[0]|values[1]]]`.
    const blanks = [...(step?.code.matchAll(/\[\[([^\n]*?\|[^\n]*?)\]\](?!\])/g) ?? [])];
    if (!step || blanks.length !== 1) return null;

    const [blank] = blanks;
    const options = blank[1].split('|').map(option => option.trim());
    if (options.some(option => !option) || new Set(options).size !== options.length) return null;
    return {
        question: step.question,
        before: step.code.slice(0, blank.index),
        after: step.code.slice(blank.index + blank[0].length),
        options,
        explanation: step.explanation,
    };
}

/** Exactly one line of the code ends with `<-`. */
export function parseBug(source: string): Bug | null {
    const step = parseCodeStep(source);
    if (!step) return null;

    const marker = /\s*<-\s*$/;
    const lines = step.code.split('\n');
    const marked = lines.flatMap((line, index) => (marker.test(line) ? [index] : []));
    if (lines.length < 2 || marked.length !== 1) return null;

    const [bug] = marked;
    lines[bug] = lines[bug].replace(marker, '');
    if (!lines[bug].trim()) return null;
    return {question: step.question, lines, bug, explanation: step.explanation};
}

/** Spaces at the ends of lines and empty lines around the output do not count. */
export function normalizeOutput(output: string): string {
    return output
        .split(/\r?\n/)
        .map(line => line.trimEnd())
        .join('\n')
        .replace(/^\n+|\n+$/g, '');
}

/** Question, `---`, code, `= output` lines, `>` explanation. */
export function parsePredict(source: string): Predict | null {
    const lines = source.split(/\r?\n/);
    const separator = lines.findIndex(line => line.trim() === '---');
    const answerStart = lines.findIndex((line, index) => index > separator && /^=( |$)/.test(line));
    if (separator < 0 || answerStart < 0) return null;

    const question = lines.slice(0, separator).join(' ').trim();
    const code = lines
        .slice(separator + 1, answerStart)
        .join('\n')
        .trimEnd();
    const answer: string[] = [];
    const explanation: string[] = [];
    for (const line of lines.slice(answerStart)) {
        if (/^=( |$)/.test(line) && explanation.length === 0) answer.push(line.slice(2));
        else if (line.startsWith('>')) explanation.push(line.slice(1).trim());
        else if (line.trim()) return null;
    }

    const expected = normalizeOutput(answer.join('\n'));
    const explained = explanation.join(' ').trim();
    if (!question || !code || !expected || !explained) return null;
    return {question, code, answer: expected, explanation: explained};
}

/** Question, lines `1. code` in the correct order, `>` explanation. */
export function parseOrder(source: string): Order | null {
    const question: string[] = [];
    const lines: string[] = [];
    const explanation: string[] = [];
    for (const line of source.split(/\r?\n/)) {
        const numbered = line.match(/^(\d+)\. (.*\S)\s*$/);
        if (numbered) {
            if (Number(numbered[1]) !== lines.length + 1 || explanation.length > 0) return null;
            lines.push(numbered[2]);
        } else if (line.startsWith('>')) explanation.push(line.slice(1).trim());
        else if (line.trim()) {
            if (lines.length > 0) return null;
            question.push(line.trim());
        }
    }

    const explained = explanation.join(' ').trim();
    // Equal lines only would leave nothing to sort.
    if (question.length === 0 || new Set(lines).size < 2 || !explained) return null;
    return {question: question.join(' '), lines, explanation: explained};
}

export function isOrdered(lines: readonly string[], order: readonly number[]): boolean {
    return order.every((line, position) => lines[line] === lines[position]);
}

/** Indexes of the items in a mixed order, the same every time for the same items. */
export function getMixedOrder(items: readonly string[]): number[] {
    let seed = 2166136261;
    for (const character of items.join('\n')) seed = Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0;

    const order = items.map((_, index) => index);
    for (let last = order.length - 1; last > 0; last--) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const other = Math.floor((seed / 2 ** 32) * (last + 1));
        [order[last], order[other]] = [order[other], order[last]];
    }
    return order;
}

/** The order of the lines shown first: never the correct one. */
export function getStartOrder(lines: readonly string[]): number[] {
    const order = getMixedOrder(lines);
    // A rotation always differs from the correct order when not all lines are equal.
    return isOrdered(lines, order) ? lines.map((_, index) => (index + 1) % lines.length) : order;
}

/** Prose has Russian words outside of quotes and tags; a name such as `HashSet` or a call has none. */
export function looksLikeCode(text: string): boolean {
    if (text.includes('`')) return false;
    const bare = text.replace(/(['"]).*?\1/g, '').replace(/>[^<]*</g, '><');
    if (/\p{Script=Cyrillic}/u.test(bare)) return false;
    return !text.includes(' ') || /[(){}[\]<>=;.:@#$_/+*-]/.test(text);
}
