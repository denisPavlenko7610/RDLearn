import type {CoursePreview, TrackCourse, TrackPreview} from '../content/preview-content';

const storageKey = 'rdlearn.branches';

function readSaved(): Record<string, unknown> {
    try {
        const saved: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}');
        return typeof saved === 'object' && saved !== null ? (saved as Record<string, unknown>) : {};
    } catch {
        return {};
    }
}

/** One option of every choice on the way; the first one until the learner decides. */
export function readBranches({id, choices = []}: TrackPreview): string[] {
    const saved = [readSaved()[id]].flat();
    return choices.map(({options}) => (options.find(option => saved.includes(option.id)) ?? options[0]).id);
}

export function saveBranches(trackId: string, branches: readonly string[]): void {
    try {
        window.localStorage.setItem(storageKey, JSON.stringify({...readSaved(), [trackId]: branches}));
    } catch {
        // The choice lasts until the page is closed.
    }
}

/** Courses on the way through the chosen branches. */
export function coursesOfBranches({courses = []}: TrackPreview, branches: readonly string[]): TrackCourse[] {
    return courses.filter(({branch}) => branch === undefined || [branch].flat().some(id => branches.includes(id)));
}

export function lessonsOfCourses(nodes: readonly TrackCourse[], courses: readonly CoursePreview[]): string[] {
    const ids = new Set(nodes.map(({courseId}) => courseId));
    return courses.filter(({id}) => ids.has(id)).flatMap(({lessonIds}) => lessonIds ?? []);
}
