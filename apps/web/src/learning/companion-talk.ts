import {messages} from '../locales/index.ts';

const {crew} = messages.companions;

export type CompanionName = keyof typeof crew;
export type CompanionMood = 'neutral' | 'happy' | 'laugh' | 'thinking' | 'surprised' | 'worried' | 'proud' | 'shy';
export type CompanionEvent = keyof (typeof crew)['mira']['reactions'];

export interface CompanionTalk {
    speaker: CompanionName;
    /** Lines the current speaker has said in a row. */
    said: number;
    /** Next chatter line of each character. It is kept between visits, so stories do not start over. */
    positions: Partial<Record<CompanionName, number>>;
    reaction?: CompanionEvent;
    reactionCounts: Partial<Record<CompanionEvent, number>>;
}

export type CompanionAction = {type: 'next'} | {type: 'another'} | {type: 'react'; event: CompanionEvent};

export interface CompanionLine {
    mood: CompanionMood;
    text: string;
}

type TalkStorage = Pick<Storage, 'getItem' | 'setItem'>;

const storageKey = 'rdlearn.companion';
const linesPerSpeaker = 3;

export const companionNames = Object.keys(crew) as CompanionName[];

const reactionMoods: Record<CompanionEvent, CompanionMood> = {
    ran: 'happy',
    passed: 'proud',
    failed: 'thinking',
    broken: 'surprised',
    crashed: 'surprised',
    stuck: 'shy',
};

function getBrowserStorage(): TalkStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        return undefined;
    }
}

export function readTalkPositions(storage = getBrowserStorage()): CompanionTalk['positions'] {
    try {
        const saved: unknown = JSON.parse(storage?.getItem(storageKey) ?? '{}');
        if (typeof saved !== 'object' || saved === null) return {};
        return Object.fromEntries(
            Object.entries(saved).filter(
                ([name, position]) =>
                    companionNames.includes(name as CompanionName) && Number.isSafeInteger(position) && position >= 0,
            ),
        );
    } catch {
        return {};
    }
}

export function saveTalkPositions({speaker, positions}: CompanionTalk, storage = getBrowserStorage()): void {
    try {
        storage?.setItem(storageKey, JSON.stringify({...positions, [speaker]: (positions[speaker] ?? 0) + 1}));
    } catch {
        // The stories start over on the next visit when browser storage is unavailable.
    }
}

/** The companion belongs to the study pages: a lesson, an exercise and the playground. */
export function hasCompanion(path: string): boolean {
    return path === '/playground' || /^\/(?:practice|learn\/[^/]+)\/[^/]+$/.test(path);
}

/** Neighbouring lessons and exercises are numbered, so each of them opens with another character. */
export function startTalk(path: string, positions: CompanionTalk['positions'] = {}): CompanionTalk {
    const number = /(\d+)$/.exec(path)?.[1];
    const heard = Object.values(positions).reduce((total, position) => total + position, 0);
    const index = number === undefined ? heard : Math.max(0, Number(number) - 1);
    return {speaker: companionNames[index % companionNames.length], said: 1, positions, reactionCounts: {}};
}

function callNext(talk: CompanionTalk): CompanionTalk {
    const index = companionNames.indexOf(talk.speaker);
    return {...talk, speaker: companionNames[(index + 1) % companionNames.length], said: 1};
}

export function continueTalk(talk: CompanionTalk, action: CompanionAction): CompanionTalk {
    if (action.type === 'react') {
        const count = talk.reactionCounts[action.event] ?? 0;
        return {
            ...talk,
            reaction: action.event,
            reactionCounts: {...talk.reactionCounts, [action.event]: count + 1},
        };
    }

    const {speaker} = talk;
    const heard: CompanionTalk = {
        ...talk,
        reaction: undefined,
        positions: {...talk.positions, [speaker]: (talk.positions[speaker] ?? 0) + 1},
    };
    if (action.type === 'another' || talk.said >= linesPerSpeaker) return callNext(heard);
    return {...heard, said: talk.said + 1};
}

export function getCompanionLine({speaker, positions, reaction, reactionCounts}: CompanionTalk): CompanionLine {
    if (reaction) {
        const lines = crew[speaker].reactions[reaction];
        return {mood: reactionMoods[reaction], text: lines[((reactionCounts[reaction] ?? 1) - 1) % lines.length]};
    }
    const {chatter} = crew[speaker];
    return chatter[(positions[speaker] ?? 0) % chatter.length];
}
