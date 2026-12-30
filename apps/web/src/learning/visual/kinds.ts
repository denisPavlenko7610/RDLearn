/** Lesson blocks that are drawn by `LessonVisual`. */
export const visualKinds = [
    'steps',
    'diagram',
    'join',
    'query',
    'terminal',
    'plane',
    'walk',
    'prompt',
    'capacity',
    'lag',
] as const;
export type VisualKind = (typeof visualKinds)[number];
