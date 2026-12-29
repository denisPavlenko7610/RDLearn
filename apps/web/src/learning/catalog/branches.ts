import type {CoursePreview, TrackCourse, TrackPreview} from '../content/preview-content';

const storageKey = 'rdlearn.branches';

function readBranches(): Record<string, unknown> {
    try {
        const saved: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}');
        return typeof saved === 'object' && saved !== null ? (saved as Record<string, unknown>) : {};
    } catch {
        return {};
    }
}

/** The framework chosen for this direction; the first one until the learner decides. */
export function readBranch({id, branches}: TrackPreview): string | undefined {
    const saved = readBranches()[id];
    return branches?.find(branch => branch.id === saved)?.id ?? branches?.[0].id;
}

export function saveBranch(trackId: string, branchId: string): void {
    try {
        window.localStorage.setItem(storageKey, JSON.stringify({...readBranches(), [trackId]: branchId}));
    } catch {
        // The choice lasts until the page is closed.
    }
}

/** Courses on the way through one branch. */
export function coursesOfBranch({courses = []}: TrackPreview, branchId: string | undefined): TrackCourse[] {
    return courses.filter(({branch}) => branch === undefined || branch === branchId);
}

export function lessonsOfCourses(nodes: readonly TrackCourse[], courses: readonly CoursePreview[]): string[] {
    const ids = new Set(nodes.map(({courseId}) => courseId));
    return courses.filter(({id}) => ids.has(id)).flatMap(({lessonIds}) => lessonIds ?? []);
}
