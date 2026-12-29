import {dockerFail} from './container.ts';

export interface Spec {
    usage: string;
    /** `--detach|-d`: other spellings follow the name that the code uses. */
    flags?: string[];
    /** Options with a value; each may be repeated. */
    options?: string[];
    /** Options end at the first value: the rest belongs to the container. */
    stops?: true;
}

export interface Arguments {
    values: string[];
    has: (flag: string) => boolean;
    get: (option: string) => string | undefined;
    all: (option: string) => string[];
}

const split = (item: string) => item.split('|');

/** `-it`, `-dp 80:80`, `--name=web` and `--name web`. */
export function readArguments(name: string, spec: Spec, words: readonly string[]): Arguments {
    const flags = new Set<string>();
    const options = new Map<string, string[]>();
    const values: string[] = [];
    const queue = [...words];
    const findFlag = (word: string) => spec.flags?.find(item => split(item).includes(word));
    const findOption = (word: string) => spec.options?.find(item => split(item).includes(word));
    for (let word = queue.shift(); word !== undefined; word = queue.shift()) {
        if (!word.startsWith('-') || word === '-') {
            values.push(word);
            if (!spec.stops) continue;
            values.push(...queue);
            break;
        }
        const [, long, assigned] = /^(--[\w-]+)=([\s\S]*)$/.exec(word) ?? [];
        const flag = findFlag(long ?? word);
        const option = findOption(long ?? word);
        if (flag) {
            if (assigned !== 'false') flags.add(split(flag)[0]);
        } else if (option) {
            const value = assigned ?? queue.shift();
            if (value === undefined) dockerFail(`flag needs an argument: ${word}`, 125);
            const key = split(option)[0];
            options.set(key, [...(options.get(key) ?? []), value!]);
        } else if (/^-[a-zA-Z]{2,}$/.test(word) && (findFlag(word.slice(0, 2)) || findOption(word.slice(0, 2)))) {
            queue.unshift(word.slice(0, 2), findFlag(word.slice(0, 2)) ? `-${word.slice(2)}` : word.slice(2));
        } else
            dockerFail(
                `unknown flag: ${word}\n\nUsage:  docker ${spec.usage}\n\nRun 'docker ${name} --help' for more information`,
                125,
            );
    }
    return {
        values,
        has: item => flags.has(item),
        get: item => options.get(item)?.at(-1),
        all: item => options.get(item) ?? [],
    };
}
