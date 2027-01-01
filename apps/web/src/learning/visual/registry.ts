import {messages} from '../../locales/index.ts';
import {arithmetic} from './algorithms/arithmetic.ts';
import {arrays} from './algorithms/arrays.ts';
import {collections} from './algorithms/collections.ts';
import {sorting} from './algorithms/sorting.ts';
import {emptyInput, type Algorithm, type Field, type VisualInput} from './frames.ts';

/** Pictures that a lesson can show with a ```` ```steps name ```` block. */
export const algorithms: Readonly<Record<string, Algorithm>> = {...arithmetic, ...arrays, ...collections, ...sorting};

export type InputTexts = Partial<Record<keyof VisualInput, string>>;

const problems = messages.lesson.visual.problems;

function readField(field: Field, text: string): number | number[] | string | {problem: string} {
    const value = text.trim();
    if (field.kind === 'text') {
        if (value.length < field.min || value.length > field.max)
            return {problem: problems.length(field.label, field.min, field.max)};
        return field.pattern && !field.pattern.test(value) ? {problem: problems.symbol(field.label)} : value;
    }
    const parts = value.split(/[\s,;]+/).filter(Boolean);
    const numbers = parts.map(Number);
    const valid = numbers.every(number => Number.isInteger(number) && number >= field.min && number <= field.max);
    if (!valid) return {problem: problems.range(field.label, field.min, field.max)};
    if (field.kind === 'number') return numbers.length === 1 ? numbers[0] : {problem: problems.one(field.label)};
    const [least, most] = field.count ?? [1, 10];
    return numbers.length >= least && numbers.length <= most
        ? numbers
        : {problem: problems.count(field.label, least, most)};
}

/** Checks the texts of all fields and returns either the input or the first problem. */
export function readInput(algorithm: Algorithm, texts: InputTexts): {input: VisualInput} | {problem: string} {
    const input = {...emptyInput};
    for (const field of algorithm.fields) {
        const value = readField(field, texts[field.name] ?? '');
        if (typeof value === 'object' && 'problem' in value) return value;
        Object.assign(input, {[field.name]: value});
    }
    const problem = algorithm.check?.(input);
    return problem ? {problem} : {input};
}

export interface StepsBlock {
    algorithm: Algorithm;
    texts: InputTexts;
    /** `code: none` leaves only the picture, for lessons where the learner cannot read C# yet. */
    hasCode: boolean;
}

/** `name: value` lines of a `steps` block; null when a name is unknown or a value does not fit the algorithm. */
export function parseSteps(name: string, source: string): StepsBlock | null {
    if (!Object.hasOwn(algorithms, name)) return null;
    const algorithm = algorithms[name];
    const texts: InputTexts = {};
    let hasCode = true;
    for (const line of source.split(/\r?\n/)) {
        if (!line.trim()) continue;
        if (line.trim() === 'code: none') {
            hasCode = false;
            continue;
        }
        const match = /^(\w+): (.*\S)\s*$/.exec(line);
        const field = algorithm.fields.find(known => known.name === match?.[1]);
        if (!match || !field) return null;
        texts[field.name] = match[2];
    }
    return 'input' in readInput(algorithm, texts) ? {algorithm, texts, hasCode} : null;
}
