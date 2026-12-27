import {useEffect, useState} from 'react';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {Icon} from '../../components/Icon';
import {LoadingState, Page, PageHeader, StateCard} from '../../components/Page';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import type {ProgressDatabase} from '../../infrastructure/progress/database';
import type {CourseManifest, CoursePackage} from '../content/preview-content';
import {readStoryEnabled} from '../story/story-mode';
import {summarizeProgress, type ProgressSummary} from './progress-summary';
import {buildShiftJournal, type ShiftJournal} from './shift-journal';
import {SkillList} from './SkillList';
import './progress-page.css';

type ProgressState =
    {status: 'loading'} | {status: 'error'} | {status: 'ready'; summary: ProgressSummary; journal: ShiftJournal};

async function loadCourses(): Promise<CoursePackage[]> {
    const manifestResponse = await fetch('/api/v1/courses');
    if (!manifestResponse.ok) throw new Error('Course catalog request failed.');
    const manifest = (await manifestResponse.json()) as CourseManifest;
    const availableCourses = manifest.courses.filter(course => course.availability !== 'in-preparation');
    return Promise.all(
        availableCourses.map(async course => {
            const response = await fetch('/api/v1/courses/' + encodeURIComponent(course.id));
            if (!response.ok) throw new Error('Course package request failed.');
            return (await response.json()) as CoursePackage;
        }),
    );
}

async function loadProgress(
    database: ProgressDatabase,
    storyEnabled: boolean,
): Promise<{summary: ProgressSummary; journal: ShiftJournal}> {
    const [lessons, attempts, events] = await database.transaction(
        'r',
        [database.lessonProgress, database.exerciseAttempts, database.achievementEvents],
        () =>
            Promise.all([
                database.lessonProgress.toArray(),
                database.exerciseAttempts.toArray(),
                database.achievementEvents.toArray(),
            ]),
    );
    const courses = storyEnabled ? await loadCourses() : [];
    return {
        summary: summarizeProgress(lessons, attempts, events),
        journal: buildShiftJournal(courses, lessons, events, storyEnabled),
    };
}

export function ProgressPage() {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const [storyEnabled] = useState(readStoryEnabled);
    const [state, setState] = useState<ProgressState>({status: 'loading'});
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let active = true;
        setState({status: 'loading'});
        void loadProgress(database, storyEnabled)
            .then(result => {
                if (active) setState({status: 'ready', ...result});
            })
            .catch(() => {
                if (active) setState({status: 'error'});
            });
        return () => {
            active = false;
        };
    }, [database, retry, progressRevision, storyEnabled]);

    return (
        <Page className="progress-page" crumbs={[{label: messages.progress.title}]}>
            <PageHeader
                character="kai"
                eyebrow={messages.progress.eyebrow}
                title={messages.progress.title}
                description={messages.progress.localNote}
            />

            {state.status === 'loading' ? (
                <LoadingState label={messages.progress.loading} />
            ) : state.status === 'error' ? (
                <StateCard icon="chart" role="alert" title={<p>{messages.progress.readError}</p>}>
                    <Button onClick={() => setRetry(value => value + 1)}>{messages.progress.retry}</Button>
                </StateCard>
            ) : (
                <>
                    <SkillList />

                    <section aria-labelledby="progress-stats-title">
                        <h2 id="progress-stats-title">{messages.progress.statistics}</h2>
                        <dl className="progress-stat-grid">
                            <div className="card progress-stat-card">
                                <dt>{messages.progress.level}</dt>
                                <dd>{state.summary.level}</dd>
                            </div>
                            <div className="card progress-stat-card">
                                <dt>{messages.progress.experience}</dt>
                                <dd>{state.summary.totalXp} XP</dd>
                            </div>
                            <div className="card progress-stat-card">
                                <dt>{messages.progress.completedLessons}</dt>
                                <dd>{state.summary.completedLessons}</dd>
                            </div>
                            <div className="card progress-stat-card">
                                <dt>{messages.progress.successfulExercises}</dt>
                                <dd>{state.summary.successfulExercises}</dd>
                            </div>
                            <div className="card progress-stat-card">
                                <dt>{messages.progress.attempts}</dt>
                                <dd>{state.summary.attempts}</dd>
                            </div>
                            <div className="card progress-stat-card">
                                <dt>{messages.progress.openedLessons}</dt>
                                <dd>{state.summary.openedLessons}</dd>
                            </div>
                        </dl>
                    </section>

                    <section aria-labelledby="progress-achievements-title">
                        <h2 id="progress-achievements-title">{messages.progress.achievements}</h2>
                        <ul className="progress-achievement-list">
                            {Object.entries(messages.achievements).map(([id, definition]) => {
                                const earned = state.summary.earnedAchievements.find(item => item.id === id);
                                return (
                                    <li className={'card' + (earned ? ' earned' : '')} key={id}>
                                        <span className="icon-tile">
                                            <Icon name="trophy" size={22} />
                                        </span>
                                        <div>
                                            <h3>{definition.title}</h3>
                                            <p>{definition.description}</p>
                                        </div>
                                        <span className={'badge' + (earned ? ' badge-available' : '')}>
                                            {earned ? messages.progress.earned : messages.progress.notYetEarned}
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>

                    {storyEnabled && (state.journal.scenes.length > 0 || state.journal.lessons.length > 0) && (
                        <section aria-labelledby="shift-journal-title" className="progress-shift-journal">
                            <h2 id="shift-journal-title">{messages.progress.shiftJournal}</h2>
                            {state.journal.scenes.length > 0 && (
                                <div>
                                    <h3>{messages.progress.shiftJournalScenes}</h3>
                                    <ul className="progress-journal-list">
                                        {state.journal.scenes.map((scene, index) =>
                                            scene.type === 'upcoming' ? (
                                                <li
                                                    className="card progress-journal-card progress-journal-upcoming"
                                                    key={`upcoming-${index}`}
                                                >
                                                    <p>{messages.progress.shiftJournalFuture}</p>
                                                </li>
                                            ) : (
                                                <li
                                                    className="card progress-journal-card"
                                                    key={`${scene.courseTitle}:${scene.moduleTitle}`}
                                                >
                                                    <p className="page-eyebrow">{scene.courseTitle}</p>
                                                    <h4>{scene.moduleTitle}</h4>
                                                    <ol className="progress-journal-scene">
                                                        {scene.entries.map((entry, entryIndex) => (
                                                            <li key={entryIndex}>
                                                                {'action' in entry ? (
                                                                    entry.action
                                                                ) : (
                                                                    <>
                                                                        <strong>
                                                                            {
                                                                                messages.companions.crew[entry.speaker]
                                                                                    .name
                                                                            }
                                                                        </strong>
                                                                        : {entry.text}
                                                                    </>
                                                                )}
                                                            </li>
                                                        ))}
                                                    </ol>
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                </div>
                            )}
                            {state.journal.lessons.length > 0 && (
                                <div>
                                    <h3>{messages.progress.shiftJournalLessons}</h3>
                                    <ul className="progress-journal-list">
                                        {state.journal.lessons.map(line => (
                                            <li
                                                className="card progress-journal-card"
                                                key={`${line.courseTitle}:${line.lessonTitle}`}
                                            >
                                                <p className="page-eyebrow">{line.courseTitle}</p>
                                                <h4>{line.lessonTitle}</h4>
                                                <p>
                                                    <strong>{messages.companions.crew[line.after.speaker].name}</strong>
                                                    : {line.after.text}
                                                </p>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </section>
                    )}

                    <p className="progress-page-note">
                        {messages.progress.dataNote} <a href="/settings">{messages.progress.settingsPage}</a>.
                    </p>
                </>
            )}
        </Page>
    );
}
