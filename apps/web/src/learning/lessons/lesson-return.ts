import type {LessonPreview} from '../content/preview-content';

/**
 * The lesson the learner came from, taken from `?from=`. It is remembered for the tab, so that the way back
 * survives a visit to an exercise. Only a lesson listed by the topic is accepted.
 */
export function readReturnLesson(content: LessonPreview): NonNullable<LessonPreview['sources']>[number] | undefined {
    if (!content.sources) return undefined;
    const key = 'lesson-return:' + content.id;
    const asked = new URLSearchParams(window.location.search).get('from');
    try {
        if (asked) window.sessionStorage.setItem(key, asked);
        const id = asked ?? window.sessionStorage.getItem(key);
        return content.sources.find(source => source.id === id);
    } catch {
        // Storage may be blocked; the link then lives as long as the address.
        return content.sources.find(source => source.id === asked);
    }
}
