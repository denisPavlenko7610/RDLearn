import type {RunnerResult} from '../../../../../packages/runner-protocol/protocol.ts';

/** What Byte the dragon shows. The pose follows the latest real event on the page. */
export type BytePose = 'rest' | 'hint' | 'joy' | 'support';
export type ByteEvent = RunnerResult['status'] | 'hint';

/** Rare small actions of the resting dragon with their duration in milliseconds. */
export const idleActions = {
    blink: 400,
    look: 2600,
    tail: 1800,
    yawn: 2400,
    stretch: 2200,
    puff: 2600,
} as const;

export type IdleAction = keyof typeof idleActions;

const idleActionNames = Object.keys(idleActions) as IdleAction[];

const poses: Partial<Record<ByteEvent, BytePose>> = {
    hint: 'hint',
    passed: 'joy',
    'failed-tests': 'support',
    'compile-error': 'support',
    'runtime-error': 'support',
    timeout: 'support',
};

/** Joy is only for passed tests: a program that has just run proves nothing yet. */
export function selectBytePose(event?: ByteEvent): BytePose {
    return (event && poses[event]) ?? 'rest';
}

/** Never repeats the previous action. */
export function pickIdleAction(previous: IdleAction | null, random = Math.random): IdleAction {
    const choices = idleActionNames.filter(name => name !== previous);
    return choices[Math.floor(random() * choices.length)];
}

/** Pause before the next action: 8–16 seconds, and 30–60 while the learner solves an exercise. */
export function getIdlePause(solving: boolean, random = Math.random): number {
    return (solving ? 30_000 : 8_000) * (1 + random());
}
