/** Lesson blocks that are drawn by `LessonVisual`. */
export const visualKinds = ['steps', 'diagram', 'join', 'query'] as const;
export type VisualKind = (typeof visualKinds)[number];
