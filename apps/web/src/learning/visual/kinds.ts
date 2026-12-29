/** Lesson blocks that are drawn by `LessonVisual`. */
export const visualKinds = ['steps', 'diagram', 'join', 'query', 'terminal', 'plane'] as const;
export type VisualKind = (typeof visualKinds)[number];
