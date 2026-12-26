import {useEffect, useState} from 'react';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {loadNextStepProgress} from '../../learning/journey/next-step';
import type {CodeSnippet, CourseManifest} from '../../learning/content/preview-content';
import {findOpenSnippets} from './snippets';
import {fetchCourse} from '../../learning/journey/useNextStep';

async function fetchAvailableCourseIds(): Promise<string[]> {
    const response = await fetch('/api/v1/courses');
    if (!response.ok) throw new Error('Course catalog request failed.');
    const {courses} = (await response.json()) as CourseManifest;
    return courses.filter(course => course.availability !== 'in-preparation').map(course => course.id);
}

/** Blocks of one course, or of every course for the playground. They are read again after every `savedKey`. */
export function useOpenSnippets(courseId: string | undefined, savedKey: string | undefined): CodeSnippet[] {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const [snippets, setSnippets] = useState<CodeSnippet[]>([]);

    useEffect(() => {
        let active = true;
        const load = async () => {
            const courseIds = courseId === undefined ? await fetchAvailableCourseIds() : [courseId];
            const [progress, courses] = await Promise.all([
                loadNextStepProgress(database),
                Promise.all(courseIds.map(fetchCourse)),
            ]);
            if (active) setSnippets(courses.flatMap(course => findOpenSnippets(course, progress)));
        };
        // The blocks only save typing: without them the editor works as usual.
        load().catch(() => {});
        return () => {
            active = false;
        };
    }, [courseId, database, progressRevision, savedKey]);

    return snippets;
}
