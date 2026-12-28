import type {CheckAward} from '../lessons/lesson-progress';
import type {PreviewExercise, StoryLine} from '../content/preview-content';

/** The line after a lesson. Lesson XP is granted once, so a repeated solution does not show it again. */
export function getStoryAfter(line: StoryLine | undefined, awarded: CheckAward | undefined, storyEnabled: boolean) {
    return storyEnabled && awarded && awarded.lesson > 0 ? line : undefined;
}


type ExerciseStory = Pick<PreviewExercise, 'request'> & {lesson: Pick<PreviewExercise['lesson'], 'after' | 'requests'>};

/** XP for an exercise is granted once, so its absence means that the program is solved again. */
export function getExerciseAfter({request, lesson}: ExerciseStory, awarded: CheckAward | undefined, storyEnabled: boolean) {
    if (request) {
        if (!storyEnabled || !awarded) return undefined;
        return {...(awarded.exercise > 0 ? request.after : request.again), speaker: request.speaker};
    }
    return getStoryAfter(lesson.after, awarded, storyEnabled);
}

/** Offered once, right after the lesson is completed; later the programs wait in the lesson itself. */
export function getRequestOffer({lesson}: ExerciseStory, awarded: CheckAward | undefined, storyEnabled: boolean) {
    return storyEnabled && awarded && awarded.lesson > 0 ? lesson.requests?.[0] : undefined;
}
