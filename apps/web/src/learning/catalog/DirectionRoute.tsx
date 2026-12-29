import {liveQuery} from 'dexie';
import {Fragment, useEffect, useState} from 'react';
import {PlaceArt} from '../../components/companions/PlaceArt';
import {Icon} from '../../components/Icon';
import {Button} from '../../components/ui';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {messages} from '../../locales/index.ts';
import type {CoursePreview, TrackCourse, TrackPreview} from '../content/preview-content';
import {fetchCourse} from '../journey/useNextStep';
import {moduleCheckPath} from '../review/module-check';
import {coursePlaces} from '../courses/places.ts';
import {UnlockRibbon} from '../courses/UnlockRibbon';
import {assessCourse, directionStates, saveSelfCredit, selfCreditPrefix} from './direction-progress';
import {LessonProgress} from './LessonProgress';
import {allCourses, readUnlocked, saveUnlocked} from './unlocked';
import './direction-card.css';

const text = messages.courseCatalog.direction;

function BranchChoice({
    branches,
    chosen,
    onChoose,
}: {
    branches: NonNullable<TrackPreview['branches']>;
    chosen?: string;
    onChoose: (id: string) => void;
}) {
    return (
        <li className="direction-fork">
            <span className="direction-marker" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 21v-8M12 13C12 8 5 9 5 4M12 13c0-5 7-4 7-9M12 13V4" strokeLinecap="round" />
                </svg>
            </span>
            <fieldset className="direction-stop">
                <legend>{text.branchTitle}</legend>
                <p>{text.branchDescription}</p>
                <div className="direction-branches">
                    {branches.map(({id, title}) => (
                        <label key={id}>
                            <input
                                type="radio"
                                name="direction-branch"
                                value={id}
                                checked={id === chosen}
                                onChange={() => onChoose(id)}
                            />
                            <span>{title}</span>
                        </label>
                    ))}
                </div>
            </fieldset>
        </li>
    );
}

/** Courses of a direction in order, with the way to open or confirm each of them. */
export function DirectionRoute({
    track,
    nodes,
    courses,
    completed,
    branch,
    onChooseBranch,
}: {
    track: TrackPreview;
    /** Courses of the chosen branch. */
    nodes: TrackCourse[];
    courses: CoursePreview[];
    completed?: ReadonlySet<string>;
    branch?: string;
    onChooseBranch: (id: string) => void;
}) {
    const database = useProgressDatabase();
    const [progress, setProgress] = useState<ReadonlyMap<string, ReturnType<typeof assessCourse>>>();
    const [loadFailed, setLoadFailed] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    const [unlocked, setUnlocked] = useState(() => readUnlocked(track.id));
    const free = unlocked.includes(allCourses);
    const unlock = (ids: string[]) => {
        saveUnlocked(track.id, ids);
        setUnlocked(ids);
    };
    const [saving, setSaving] = useState(false);
    const [confirming, setConfirming] = useState<string>();

    useEffect(() => {
        const packages = Promise.all(
            (track.courses ?? []).filter(node => node.hasPackage).map(node => fetchCourse(node.courseId)),
        );
        const subscription = liveQuery(async () => {
            const [courses, exercises, checks, metadata] = await Promise.all([
                packages,
                database.exerciseProgress.toArray(),
                database.moduleChecks.toArray(),
                database.metadata.where('key').startsWith(selfCreditPrefix).toArray(),
            ]);
            const records = new Map(exercises.map(record => [record.exerciseId, record]));
            const self = new Set(metadata.filter(record => typeof record.value === 'number').map(record => record.key));
            return new Map(
                courses.map(course => [
                    course.id,
                    assessCourse(
                        course,
                        records,
                        new Map(
                            checks.filter(check => check.courseId === course.id).map(check => [check.moduleId, check]),
                        ),
                        self,
                    ),
                ]),
            );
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

    if (loadFailed)
        return (
            <p className="direction-status" role="alert">
                {messages.course.progressError}
            </p>
        );
    if (!progress)
        return (
            <p className="direction-status" role="status">
                {text.loading}
            </p>
        );
    const states = directionStates(nodes, progress);
    const fork = nodes.findIndex(node => node.branch !== undefined);
    const previews = new Map(courses.map(course => [course.id, course]));
    return (
        <>
            {states.some(({node, blockers}) => node.hasPackage && blockers.length > 0) && (
                <div className="direction-status">
                    <p>{text.freeDescription}</p>
                    {free ? (
                        <Button onClick={() => unlock([])}>{text.lock}</Button>
                    ) : (
                        <Button className="unlock-button" onClick={() => unlock([allCourses])}>
                            {messages.levels.lock.unlock}
                            <UnlockRibbon />
                        </Button>
                    )}
                </div>
            )}
            <ol className="direction-route">
                {states.map(({node, course, credited, blockers}, index) => {
                    const {courseId, title, moduleLevels} = node;
                    const credit = course?.credit;
                    const revision = course?.revision;
                    const ahead = free || unlocked.includes(courseId);
                    const open = (ahead || blockers.length === 0) && node.hasPackage;
                    const state = credited ? 'done' : !node.hasPackage ? 'soon' : open ? 'open' : 'locked';
                    const preview = previews.get(courseId);
                    return (
                        <Fragment key={courseId}>
                            {index === fork && track.branches && (
                                <BranchChoice branches={track.branches} chosen={branch} onChoose={onChooseBranch} />
                            )}
                            <li data-state={state}>
                                <span className="direction-marker" aria-hidden="true">
                                    {state === 'done' ? (
                                        <Icon name="check" size={18} />
                                    ) : state === 'locked' ? (
                                        <Icon name="lock" size={18} />
                                    ) : (
                                        index + 1
                                    )}
                                </span>
                                <div className="direction-stop">
                                    <div className="direction-title">
                                        {open ? (
                                            <a href={'/learn/' + courseId + (ahead ? '?free=1' : '')}>{title}</a>
                                        ) : (
                                            <span>{title}</span>
                                        )}
                                        {!node.required && <span className="badge">{text.optional}</span>}
                                        {node.level && !node.moduleLevels && (
                                            <span className="badge">{text.levels[node.level]}</span>
                                        )}
                                        {!course?.ready && (
                                            <span className="badge">
                                                {node.hasPackage ? text.growing : messages.courseCatalog.inPreparation}
                                            </span>
                                        )}
                                    </div>
                                    {preview && <p>{preview.description}</p>}
                                    {preview && (
                                        <LessonProgress lessonIds={preview.lessonIds ?? []} completed={completed} />
                                    )}
                                    {moduleLevels &&
                                        (['junior', 'middle'] as const).map(level => (
                                            <p key={level}>
                                                {text.levelModules(text.levels[level], moduleLevels[level].join(', '))}
                                            </p>
                                        ))}
                                    {!ahead && blockers.length > 0 && <p>{text.blocked(blockers.join(', '))}</p>}
                                    {state === 'locked' && (
                                        <Button
                                            className="direction-unlock"
                                            aria-label={text.unlockCourse(title)}
                                            onClick={() => unlock([...unlocked, courseId])}
                                        >
                                            <Icon name="lock" size={16} />
                                            {messages.levels.lock.unlock}
                                        </Button>
                                    )}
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
                                {coursePlaces[courseId] && (
                                    <PlaceArt place={coursePlaces[courseId]} lit={state === 'open' || state === 'done'} />
                                )}
                            </li>
                        </Fragment>
                    );
                })}
            </ol>
        </>
    );
}
