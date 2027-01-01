import {messages} from '../../locales/index.ts';
import {courseGuide, isCourseGuide} from './course-guide.ts';

const {crew} = messages.companions;

export type CompanionName = keyof typeof crew;
export type CompanionMood = 'neutral' | 'happy' | 'laugh' | 'thinking' | 'surprised' | 'worried' | 'proud' | 'shy';
export type CompanionEvent =
    'ran' | 'passed' | 'failed' | 'broken' | 'crashed' | 'stuck' | 'struggle' | 'fixed' | 'returned';

export interface CompanionStoryLine {
    speaker: CompanionName;
    text: string;
}

export interface CompanionTalk {
    speaker: CompanionName;
    /** Lines the current speaker has said in a row. */
    said: number;
    /** Lesson chapters opened so far on this page. */
    steps?: number;
    /** Next chatter line of each character. It is kept between visits, so stories do not start over. */
    positions: Partial<Record<CompanionName, number>>;
    deltaAvailable?: boolean;
    lessonResolved?: boolean;
    storyLines?: readonly CompanionStoryLine[];
    storyLineIndex?: number;
    guide?: CompanionName;
    /** The same line as on the previous page: nothing new was told. */
    kept?: boolean;
    reaction?: CompanionEvent;
    reactionCounts: Partial<Record<CompanionEvent, number>>;
}

export type CompanionAction =
    | {type: 'next'}
    | {type: 'step'}
    | {type: 'react'; event: CompanionEvent}
    | {type: 'lesson'; lessonId?: string; courseId?: string; storyLines?: readonly CompanionStoryLine[]}
    | {type: 'move'; path: string};

export interface CompanionLine {
    mood: CompanionMood;
    text: string;
}

type TalkStorage = Pick<Storage, 'getItem' | 'setItem'>;

const storageKey = 'rdlearn.companion';
const seenKey = 'rdlearn.companion-seen';
const quietKey = 'rdlearn.companion-quiet';
/** Outside the study pages one line stays this long, whatever pages are opened. */
const quietMs = 30 * 60 * 1000;
const absenceMs = 7 * 24 * 60 * 60 * 1000;
/** So many failed checks in a row mean the learner is stuck. */
export const failuresToStruggle = 3;
const linesPerSpeaker = 3;
/** A new line on every chapter would pull the eyes away from the lesson. */
const stepsPerLine = 10;

export const companionNames = Object.keys(crew) as CompanionName[];
const rotatingCompanions = companionNames.filter(name => !isCourseGuide(name));
const earlyCompanions = rotatingCompanions.filter(name => name !== 'delta');
/** Mira, Ren and Sam stand in the page headers, so somebody else keeps company in the sidebar there. */
const quietCompanions = earlyCompanions.filter(name => !['mira', 'ren', 'sam'].includes(name));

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

export function saveTalkPositions({speaker, positions, kept}: CompanionTalk, storage = getBrowserStorage()): void {
    if (kept) return;
    try {
        storage?.setItem(storageKey, JSON.stringify({...positions, [speaker]: (positions[speaker] ?? 0) + 1}));
    } catch {
        // The stories start over on the next visit when browser storage is unavailable.
    }
}

/** True on the first visit of a study page after a week away. */
export function takeReturn(now = Date.now(), storage = getBrowserStorage()): boolean {
    try {
        const seen = Number(storage?.getItem(seenKey));
        storage?.setItem(seenKey, String(now));
        return seen > 0 && now - seen >= absenceMs;
    } catch {
        return false;
    }
}

/** What a check means after `failures` failed ones in a row. */
export function followCheck(failures: number, event: CompanionEvent): {failures: number; event: CompanionEvent} {
    if (event === 'ran') return {failures, event};
    if (event === 'passed') return {failures: 0, event: failures > 0 ? 'fixed' : 'passed'};
    const next = failures + 1;
    return {failures: next, event: next % failuresToStruggle === 0 ? 'struggle' : event};
}

/** On the study pages (a lesson, an exercise and the playground) the companion reacts and tells new stories. */
export function hasCompanion(path: string): boolean {
    return path === '/playground' || /^\/(?:practice|learn\/[^/]+)\/[^/]+$/.test(path);
}

/** On every other page the same character keeps the same line for half an hour. */
function startQuietTalk(
    positions: CompanionTalk['positions'],
    storage = getBrowserStorage(),
    now = Date.now(),
): CompanionTalk {
    const quiet = {said: 1, reactionCounts: {}, lessonResolved: true};
    try {
        const saved = JSON.parse(storage?.getItem(quietKey) ?? 'null') as {
            speaker: CompanionName;
            position: number;
            at: number;
        } | null;
        const speaker = saved && quietCompanions.find(name => name === saved.speaker);
        if (speaker && now - saved.at < quietMs && Number.isSafeInteger(saved.position)) {
            return {...quiet, speaker, positions: {...positions, [speaker]: saved.position}, kept: true};
        }
    } catch {
        // A broken record only means a new line.
    }
    const heard = Object.values(positions).reduce((total, position) => total + position, 0);
    const speaker = quietCompanions[heard % quietCompanions.length];
    try {
        storage?.setItem(quietKey, JSON.stringify({speaker, position: positions[speaker] ?? 0, at: now}));
    } catch {
        // Without storage every page simply starts a new line.
    }
    return {...quiet, speaker, positions};
}

/** Neighbouring lessons and exercises are numbered, so each of them opens with another character. */
export function startTalk(path: string, positions: CompanionTalk['positions'] = {}): CompanionTalk {
    if (!hasCompanion(path)) return startQuietTalk(positions);
    const number = /(\d+)$/.exec(path)?.[1];
    const heard = Object.values(positions).reduce((total, position) => total + position, 0);
    const index = number === undefined ? heard : Math.max(0, Number(number) - 1);
    return {speaker: earlyCompanions[index % earlyCompanions.length], said: 1, positions, reactionCounts: {}};
}

function callNext(talk: CompanionTalk): CompanionTalk {
    if (talk.guide) return {...talk, said: 1};
    const names: readonly CompanionName[] = talk.deltaAvailable ? rotatingCompanions : earlyCompanions;
    const index = names.indexOf(talk.speaker);
    return {...talk, speaker: names[(index + 1) % names.length], said: 1};
}

export function continueTalk(talk: CompanionTalk, action: CompanionAction): CompanionTalk {
    if (action.type === 'move') return startTalk(action.path, readTalkPositions());

    if (action.type === 'lesson') {
        const guide = courseGuide(action.courseId);
        const storyLines = action.storyLines?.length ? action.storyLines : undefined;
        const entered = {
            ...talk,
            guide,
            lessonResolved: true,
            storyLines,
            storyLineIndex: storyLines ? 0 : undefined,
        };
        if (guide) {
            return talk.speaker === guide
                ? entered
                : {...entered, speaker: guide, said: 1, deltaAvailable: false};
        }
        const lessonNumber = /^cs-lesson-(\d+)$/.exec(action.lessonId ?? '')?.[1];
        const deltaAvailable = Number(lessonNumber) > 11;
        if (storyLines) {
            return {...entered, speaker: storyLines[0].speaker, said: 1, deltaAvailable, reaction: undefined};
        }
        if (talk.guide) return {...entered, deltaAvailable, speaker: earlyCompanions[0], said: 1, reaction: undefined};
        if (deltaAvailable === Boolean(talk.deltaAvailable)) return entered;
        if (deltaAvailable && talk.positions.delta === undefined) {
            return {...entered, deltaAvailable, speaker: 'delta', said: 1, reaction: undefined};
        }
        if (!deltaAvailable && talk.speaker === 'delta') {
            return {...entered, deltaAvailable, speaker: earlyCompanions[0], said: 1, reaction: undefined};
        }
        return {...entered, deltaAvailable};
    }

    if (action.type === 'react') {
        const count = talk.reactionCounts[action.event] ?? 0;
        return {
            ...talk,
            reaction: action.event,
            reactionCounts: {...talk.reactionCounts, [action.event]: count + 1},
        };
    }

    if (action.type === 'step') {
        const steps = (talk.steps ?? 0) + 1;
        const quiet: CompanionTalk = {...talk, steps, reaction: undefined};
        return steps % stepsPerLine === 0 ? continueTalk(quiet, {type: 'next'}) : quiet;
    }

    if (talk.storyLines && talk.storyLineIndex !== undefined) {
        const nextIndex = talk.storyLineIndex + 1;
        if (nextIndex < talk.storyLines.length) {
            return {
                ...talk,
                speaker: talk.storyLines[nextIndex].speaker,
                storyLineIndex: nextIndex,
                said: 1,
                reaction: undefined,
            };
        }
        return {...talk, storyLines: undefined, storyLineIndex: undefined, said: 1, reaction: undefined};
    }

    const {speaker} = talk;
    const heard: CompanionTalk = {
        ...talk,
        reaction: undefined,
        positions: {...talk.positions, [speaker]: (talk.positions[speaker] ?? 0) + 1},
    };
    if (talk.said >= linesPerSpeaker) return callNext(heard);
    return {...heard, said: talk.said + 1};
}
