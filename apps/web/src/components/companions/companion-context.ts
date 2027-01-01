import {createContext, useContext, useEffect} from 'react';
import type {CompanionAction, CompanionStoryLine} from '../../learning/story/companion-talk';

export const CompanionContext = createContext<(action: CompanionAction) => void>(() => {});

/** Tells the character in the sidebar what has just happened on the page. */
export function useCompanion() {
    return useContext(CompanionContext);
}

/** Resolve story availability from the lesson behind this page, including exercise routes. */
export function useCompanionLesson(
    lessonId?: string,
    courseId?: string,
    storyLines?: readonly CompanionStoryLine[],
): void {
    const tellCompanion = useCompanion();
    useEffect(() => {
        tellCompanion({type: 'lesson', lessonId, courseId, storyLines});
    }, [tellCompanion, lessonId, courseId, storyLines]);
}
