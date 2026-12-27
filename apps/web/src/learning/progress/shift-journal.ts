import type {AchievementEvent, LessonProgress} from '../../infrastructure/progress/database';
import type {CompletionSceneEntry, CoursePackage, StoryLine} from '../content/preview-content';

export type JournalScene =
    {type: 'opened'; courseTitle: string; moduleTitle: string; entries: CompletionSceneEntry[]} | {type: 'upcoming'};

export interface JournalLessonLine {
    courseTitle: string;
    lessonTitle: string;
    after: StoryLine;
}

export interface ShiftJournal {
    scenes: JournalScene[];
    lessons: JournalLessonLine[];
}

const moduleCompletedEventType = 'module-completed';

export function buildShiftJournal(
    courses: readonly CoursePackage[],
    lessonProgress: readonly LessonProgress[],
    achievementEvents: readonly AchievementEvent[],
    storyEnabled = true,
): ShiftJournal {
    if (!storyEnabled) return {scenes: [], lessons: []};

    const completedModules = new Set(
        achievementEvents.filter(event => event.type === moduleCompletedEventType).map(event => event.objectId),
    );
    const completedLessons = new Set(
        lessonProgress.filter(progress => progress.completedAt !== undefined).map(progress => progress.lessonId),
    );
    const scenes: JournalScene[] = [];
    const lessons: JournalLessonLine[] = [];

    for (const course of courses) {
        for (const module of course.modules) {
            const entries = module.completion?.scene;
            if (!entries?.length) continue;

            scenes.push(
                completedModules.has(module.id)
                    ? {type: 'opened', courseTitle: course.title, moduleTitle: module.title, entries}
                    : {type: 'upcoming'},
            );

            for (const lesson of module.lessons) {
                if (lesson.after && completedLessons.has(lesson.id)) {
                    lessons.push({courseTitle: course.title, lessonTitle: lesson.title, after: lesson.after});
                }
            }
        }
    }

    return {scenes, lessons};
}
