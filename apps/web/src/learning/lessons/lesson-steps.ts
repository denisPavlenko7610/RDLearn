import {getMarkdownHeadings} from '../content/heading-anchors.ts';

export interface LessonStep {
    /** Id of the heading that opens the step; it also names the saved place. */
    id: string;
    headingIds: string[];
}

/** Heading id of the exercise list, which is the last step of every lesson. */
export const exercisesStepId = 'lesson-exercises-title';

/** One step for every `##` section, then the exercises. The introduction belongs to the first step. */
export function getLessonSteps(markdown: string): LessonStep[] {
    const steps: LessonStep[] = [];
    const introduction: string[] = [];
    for (const {id, depth, nested} of getMarkdownHeadings(markdown)) {
        if (depth === 2 && !nested) steps.push({id, headingIds: [id]});
        else (steps.at(-1)?.headingIds ?? introduction).push(id);
    }
    steps.push({id: exercisesStepId, headingIds: [exercisesStepId]});
    steps[0].headingIds.unshift(...introduction);
    return steps;
}

/** Returns -1 for a heading that is not in the lesson. */
export function findStepIndex(steps: readonly LessonStep[], headingId: string): number {
    return steps.findIndex(step => step.headingIds.includes(headingId));
}
