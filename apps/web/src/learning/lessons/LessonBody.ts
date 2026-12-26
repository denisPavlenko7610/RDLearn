import {stripStorySections} from '../story/story-content.ts';

export function getVisibleLessonMarkdown(markdown: string, storyEnabled: boolean, storySectionHeading: string): string {
    return storyEnabled ? markdown : stripStorySections(markdown, storySectionHeading);
}
