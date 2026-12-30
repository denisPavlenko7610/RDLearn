import {getLessonOutline, getMarkdownHeadings} from '../content/heading-anchors.ts';

export interface LessonStep {
    /** Id of the element that opens the step; it also names the saved place. */
    id: string;
    headingIds: string[];
    /** Index of the chapter that holds the step. */
    chapter: number;
}

export interface LessonChapter {
    id: string;
    /** The exercises have no title here: the page names them. */
    title?: string;
    /** Indexes of the first and the last step. */
    first: number;
    last: number;
}

export interface LessonPlan {
    steps: LessonStep[];
    chapters: LessonChapter[];
}

/** Heading id of the exercise list, which is the last step of every lesson. */
export const exercisesStepId = 'lesson-exercises-title';

/** Every `##` section is a chapter of small steps, then come the exercises. The introduction belongs to the first step. */
export function getLessonPlan(markdown: string): LessonPlan {
    const steps: LessonStep[] = [];
    const chapters: LessonChapter[] = [];
    for (const {id, title, pieces} of getLessonOutline(markdown)) {
        const first = steps.length;
        steps.push(...pieces.map(piece => ({...piece, chapter: chapters.length})));
        chapters.push({id, title, first, last: steps.length - 1});
    }
    steps.push({id: exercisesStepId, headingIds: [exercisesStepId], chapter: chapters.length});
    chapters.push({id: exercisesStepId, first: steps.length - 1, last: steps.length - 1});
    const known = new Set(steps.flatMap(step => step.headingIds));
    const introduction = getMarkdownHeadings(markdown).filter(({id}) => !known.has(id));
    steps[0].headingIds.unshift(...introduction.map(({id}) => id));
    return {steps, chapters};
}

/** Returns -1 for a heading or a saved place that is not in the lesson. */
export function findStepIndex(steps: readonly LessonStep[], id: string): number {
    const index = steps.findIndex(step => step.id === id || step.headingIds.includes(id));
    if (index >= 0) return index;
    // The chapter became shorter after an edit: its last step is the nearest place.
    const [chapterId, piece] = id.split('~');
    return piece ? steps.findLastIndex(step => step.id.split('~')[0] === chapterId) : -1;
}

/** Ids of the sections and steps that the learner does not see: other chapters and what is not opened yet. */
export function findHidden({steps, chapters}: LessonPlan, chapter: number, current: number): Set<string> {
    return new Set([
        ...chapters.filter((_, index) => index !== chapter).map(({id}) => id),
        ...steps.filter((step, index) => step.chapter === chapter && index > current).map(({id}) => id),
    ]);
}
