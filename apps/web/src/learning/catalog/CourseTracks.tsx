import {liveQuery} from 'dexie';
import {useEffect, useState} from 'react';
import {Icon} from '../../components/Icon';
import {Button} from '../../components/ui';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {messages} from '../../locales/index.ts';
import type {CoursePreview, TrackPreview} from '../content/preview-content';
import {fetchCourse} from '../journey/useNextStep';
import {moduleCheckPath} from '../review/module-check';
import {assessCourse, directionStates, saveSelfCredit, selfCreditPrefix} from './direction-progress';
import './direction-card.css';

const text = messages.courseCatalog.direction;

function DirectionCourses({track}: { track: TrackPreview }) {
    const database = useProgressDatabase();
    const [progress, setProgress] = useState<ReadonlyMap<string, ReturnType<typeof assessCourse>>>();
    const [loadFailed, setLoadFailed] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    const [free, setFree] = useState(false);
    const [saving, setSaving] = useState(false);
    const [confirming, setConfirming] = useState<string>();

    useEffect(() => {
        const packages = Promise.all((track.courses ?? []).filter(node => node.hasPackage)
            .map(node => fetchCourse(node.courseId)));
        const subscription = liveQuery(async () => {
            const [courses, exercises, checks, metadata] = await Promise.all([
                packages, database.exerciseProgress.toArray(), database.moduleChecks.toArray(),
                database.metadata.where('key').startsWith(selfCreditPrefix).toArray(),
            ]);
            const records = new Map(exercises.map(record => [record.exerciseId, record]));
            const self = new Set(metadata.filter(record => typeof record.value === 'number').map(record => record.key));
            return new Map(courses.map(course => [
                course.id,
                assessCourse(course, records, new Map(checks.filter(check => check.courseId === course.id)
                    .map(check => [check.moduleId, check])), self),
            ]));
        }).subscribe({next: setProgress, error: () => setLoadFailed(true)});
        return () => subscription.unsubscribe();
    }, [database, track]);

    async function confirm(courseId: string, revision: number) {
        setSaveFailed(false);
        setSaving(true);
        try {
            await saveSelfCredit(database, courseId, revision);
            setConfirming(undefined);
        } catch {
            setSaveFailed(true);
        } finally {
            setSaving(false);
        }
    }

    if (loadFailed) return <p className="direction-status" role="alert">{messages.course.progressError}</p>;
    if (!progress) return <p className="direction-status" role="status">{text.loading}</p>;
    const states = directionStates(track.courses ?? [], progress);
    return (
        <>
            {states.some(({node, blockers}) => node.hasPackage && blockers.length > 0) && (
                <div className="direction-status">
                    <p>{text.freeDescription}</p>
                    <Button aria-pressed={free} onClick={() => setFree(!free)}>Free</Button>
                </div>
            )}
            <ol className="direction-route">
                {states.map(({node, course, credited, blockers}, index) => {
                    const {courseId, title, moduleLevels} = node;
                    const credit = course?.credit;
                    const revision = course?.revision;
                    const open = (free || blockers.length === 0) && node.hasPackage;
                    const state = credited ? 'done' : !course?.ready ? 'soon' : open ? 'open' : 'locked';
                    return (
                        <li key={courseId} data-state={state}>
                            <span className="direction-marker" aria-hidden="true">
                                {state === 'done' ? (
                                    <Icon name="check" size={18}/>
                                ) : state === 'locked' ? (
                                    <Icon name="lock" size={18}/>
                                ) : (
                                    index + 1
                                )}
                            </span>
                            <div className="direction-stop">
                                <div className="direction-title">
                                    {open ? <a href={'/learn/' + courseId + (free ? '?free=1' : '')}>{title}</a> :
                                        <span>{title}</span>}
                                    {!node.required && <span className="badge">{text.optional}</span>}
                                    {node.level && !node.moduleLevels &&
                                        <span className="badge">{text.levels[node.level]}</span>}
                                    {!course?.ready &&
                                        <span className="badge">{messages.courseCatalog.inPreparation}</span>}
                                </div>
                                {moduleLevels && (['junior', 'middle'] as const).map(level => (
                                    <p key={level}>
                                        {text.levelModules(text.levels[level], moduleLevels[level].join(', '))}
                                    </p>
                                ))}
                                {!free && blockers.length > 0 && <p>{text.blocked(blockers.join(', '))}</p>}
                                {credit && <p>{text.credit[credit]}</p>}
                                {blockers.length === 0 &&
                                    course &&
                                    revision !== undefined &&
                                    credit !== 'course' &&
                                    credit !== 'assessment' && (
                                        <details>
                                            <summary>{text.known}</summary>
                                            {course.assessment.length > 0 && (
                                                <>
                                                    <p>{text.checkModules}</p>
                                                    <ul>
                                                        {course.assessment.map(module => (
                                                            <li key={module.id}>
                                                                <a href={moduleCheckPath(courseId, module.id)}>
                                                                    {module.title}
                                                                </a>
                                                                {module.complete && ' · ' + text.moduleCredited}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </>
                                            )}
                                            {!credit &&
                                                (confirming === courseId ? (
                                                    <>
                                                        <p>{text.confirmDescription}</p>
                                                        <div className="direction-actions">
                                                            <Button
                                                                variant="primary"
                                                                disabled={saving}
                                                                onClick={() => void confirm(courseId, revision)}
                                                            >
                                                                {text.confirm}
                                                            </Button>
                                                            <Button
                                                                disabled={saving}
                                                                onClick={() => setConfirming(undefined)}
                                                            >
                                                                {text.cancel}
                                                            </Button>
                                                        </div>
                                                        {saveFailed && <p role="alert">{text.saveFailed}</p>}
                                                    </>
                                                ) : (
                                                    <Button
                                                        onClick={() => {
                                                            setSaveFailed(false);
                                                            setConfirming(courseId);
                                                        }}
                                                    >
                                                        {text.selfCredit}
                                                    </Button>
                                                ))}
                                        </details>
                                    )}
                            </div>
                        </li>
                    );
                })}
            </ol>
        </>
    );
}

export function CourseTracks({tracks, courses}: { tracks: TrackPreview[]; courses: CoursePreview[] }) {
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
            <div className="direction-grid">
                {tracks.map(track => {
                    const lessonIds = new Set(track.lessonIds);
                    const completed = completedLessons
                        ? [...lessonIds].filter(id => completedLessons.has(id)).length
                        : undefined;
                    return (
                        <details key={track.id} className="card direction-card"
                                 aria-labelledby={`track-${track.id}-title`}>
                            <summary className="direction-head">
                                <h3 id={`track-${track.id}-title`}>{track.title}</h3>
                                {!progressFailed && completed !== undefined && (
                                    <>
                                        <progress
                                            className="direction-bar"
                                            aria-label={messages.courseCatalog.trackProgress(completed, lessonIds.size)}
                                            max={Math.max(lessonIds.size, 1)}
                                            value={completed}
                                        />
                                        <p className="direction-facts">
                                            {messages.courseCatalog.trackProgress(completed, lessonIds.size)}
                                        </p>
                                    </>
                                )}
                            </summary>
                            {track.courses ? <DirectionCourses track={track}/> : <ol className="direction-status">
                                {track.courseIds.map(id => {
                                    const course = coursesById.get(id);
                                    return course && <li key={id}><a href={'/learn/' + id}>{course.title}</a></li>;
                                })}
                            </ol>}
                        </details>
                    );
                })}
            </div>
        </section>
    );
}
