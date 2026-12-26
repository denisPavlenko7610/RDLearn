import type {CheckAward} from '../lessons/lesson-progress';
import type {StoryLine} from '../content/preview-content';

/** The line after a lesson. Lesson XP is granted once, so a repeated solution does not show it again. */
export function getStoryAfter(line: StoryLine | undefined, awarded: CheckAward | undefined, storyEnabled: boolean) {
    return storyEnabled && awarded && awarded.lesson > 0 ? line : undefined;
}
