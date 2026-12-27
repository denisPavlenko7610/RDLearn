import {liveQuery} from 'dexie';
import {useEffect, useState} from 'react';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {messages} from '../../locales/index.ts';
import type {CoursePreview, TrackPreview} from '../content/preview-content';

export function CourseTracks({tracks, courses}: {tracks: TrackPreview[]; courses: CoursePreview[]}) {
    const database = useProgressDatabase();
    const [completedLessons, setCompletedLessons] = useState<ReadonlySet<string>>();
    const [progressFailed, setProgressFailed] = useState(false);

    useEffect(() => {
        const subscription = liveQuery(async () => {
            const records = await database.lessonProgress.toArray();
            return new Set(records.filter(record => record.completedAt !== undefined).map(record => record.lessonId));
        }).subscribe({
            next: completed => {
                setCompletedLessons(completed);
                setProgressFailed(false);
            },
            error: () => setProgressFailed(true),
        });
        return () => subscription.unsubscribe();
    }, [database]);

    const coursesById = new Map(courses.map(course => [course.id, course]));
    return (
        <section className="catalog-tracks" aria-labelledby="course-tracks-title">
            <h2 id="course-tracks-title">{messages.courseCatalog.tracks}</h2>
            {progressFailed && <p role="status">{messages.course.progressError}</p>}
            <div className="card-grid">
                {tracks.map(track => {
                    const lessonIds = new Set(track.lessonIds);
                    const completed = completedLessons
                        ? [...lessonIds].filter(id => completedLessons.has(id)).length
                        : undefined;
                    return (
                        <article key={track.id} className="card" aria-labelledby={`track-${track.id}-title`}>
                            <h3 id={`track-${track.id}-title`}>{track.title}</h3>
                            {!progressFailed && completed !== undefined && (
                                <p>{messages.courseCatalog.trackProgress(completed, lessonIds.size)}</p>
                            )}
                            <ol>
                                {track.courseIds.map(id => {
                                    const course = coursesById.get(id);
                                    return course && <li key={id}><a href={'/learn/' + id}>{course.title}</a></li>;
                                })}
                            </ol>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
