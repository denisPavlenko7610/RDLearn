import {useEffect, useState} from 'react';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {findActiveCourse, loadNextStepProgress} from '../journey/next-step';
import type {CourseManifest} from '../content/preview-content';
import {fetchCourse} from '../journey/useNextStep';

const catalogPath = '/learn';

/** Page of the course the learner is on; the catalog until it is known. */
export function useActiveCoursePath(page: string): string {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    // `page` makes the answer fresh after every navigation; the previous one stays on screen meanwhile.
    const [path, setPath] = useState(catalogPath);

    useEffect(() => {
        let active = true;
        async function findPath(): Promise<string> {
            const response = await fetch('/api/v1/courses');
            if (!response.ok) throw new Error('Course list request failed.');
            const {courses} = (await response.json()) as CourseManifest;
            const published = courses.filter(course => course.availability !== 'in-preparation');
            // With a single course there is nothing to choose, so its package is not needed.
            if (published.length === 1) return catalogPath + '/' + published[0].id;
            const [packages, progress] = await Promise.all([
                Promise.all(published.map(course => fetchCourse(course.id))),
                loadNextStepProgress(database),
            ]);
            const course = findActiveCourse(packages, progress);
            return course ? catalogPath + '/' + course.id : catalogPath;
        }
        void findPath()
            .catch(() => catalogPath)
            .then(found => {
                if (active) setPath(found);
            });
        return () => {
            active = false;
        };
    }, [database, progressRevision, page]);

    return path;
}
