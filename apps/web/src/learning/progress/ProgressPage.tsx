import {useEffect, useState} from 'react';
import {visitsCounted} from '../../infrastructure/analytics/visits';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {Icon} from '../../components/Icon';
import {LoadingState, Page, PageHeader, StateCard} from '../../components/Page';
import {CharacterArt} from '../../components/companions/CharacterArt';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import type {ProgressDatabase} from '../../infrastructure/progress/database';
import type {CourseManifest, CoursePackage, ExerciseLanguage} from '../content/preview-content';
import {runnerLanguages, type RunnerLanguage} from '../../../../../packages/runner-protocol/languages.ts';
import {LevelLadder} from '../courses/LevelLadder';
import {useLadders} from '../courses/useLadders';
import {readStoryEnabled} from '../story/story-mode';
import {summarizeProgress, type ProgressSummary} from './progress-summary';
import {buildHeroPrograms, type HeroProgramsBySpeaker} from './hero-programs';
import {buildShiftJournal, type ShiftJournal} from './shift-journal';
import {SkillList} from './SkillList';
import {VisitorsLine} from '../info/VisitorsLine';
import './progress-page.css';

type ProgressState =
    | {status: 'loading'}
    | {status: 'error'}
    | {status: 'ready'; summary: ProgressSummary; journal: ShiftJournal; heroPrograms: HeroProgramsBySpeaker[]};

const runnerNames = Object.fromEntries(
    Object.entries(runnerLanguages).map(([language, {name}]) => [language, name]),
) as Record<RunnerLanguage, string>;
const languageNames: Record<ExerciseLanguage, string> = {
    ...runnerNames,
    shell: messages.practice.terminal.name,
    html: messages.practiceCatalog.pages,
    react: messages.practiceCatalog.react,
    vue: messages.practiceCatalog.vue,
    angular: messages.practiceCatalog.angular,
    playwright: messages.practiceCatalog.playwright,
};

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
): Promise<{summary: ProgressSummary; journal: ShiftJournal; heroPrograms: HeroProgramsBySpeaker[]}> {
    const [lessons, attempts, events, exerciseProgress] = await database.transaction(
        'r',
        [database.lessonProgress, database.exerciseAttempts, database.achievementEvents, database.exerciseProgress],
        () =>
            Promise.all([
                database.lessonProgress.toArray(),
                database.exerciseAttempts.toArray(),
                database.achievementEvents.toArray(),
                database.exerciseProgress.toArray(),
            ]),
    );
    const courses = storyEnabled ? await loadCourses() : [];
    return {
        summary: summarizeProgress(lessons, attempts, events),
        journal: buildShiftJournal(courses, lessons, events, storyEnabled),
        heroPrograms: buildHeroPrograms(courses, exerciseProgress, storyEnabled),
    };
}

export function ProgressPage() {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const [storyEnabled] = useState(readStoryEnabled);
    const [state, setState] = useState<ProgressState>({status: 'loading'});
    const [retry, setRetry] = useState(0);
    const levels = useLadders('started');
    const ladders = levels.status === 'ready' ? levels.ladders : [];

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
            <PageHeader character="kai" title={messages.progress.title} />

            {state.status === 'loading' ? (
                <LoadingState label={messages.progress.loading} />
            ) : state.status === 'error' ? (
                <StateCard icon="chart" role="alert" title={<p>{messages.progress.readError}</p>}>
                    <Button onClick={() => setRetry(value => value + 1)}>{messages.progress.retry}</Button>
                </StateCard>
            ) : (
                <>
                    {ladders.map(ladder => (
                        <LevelLadder key={ladder.id} ladder={ladder} />
                    ))}

                    <SkillList />

                    <section aria-labelledby="progress-stats-title">
                        <h2 id="progress-stats-title">{messages.progress.statistics}</h2>
                        <dl className="progress-stat-grid">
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
                        </dl>
                    </section>

                    {storyEnabled && state.heroPrograms.length > 0 && (
                        <section aria-labelledby="progress-hero-programs-title" className="progress-hero-programs">
                            <h2 id="progress-hero-programs-title">{messages.progress.heroPrograms}</h2>
                            <ul className="progress-hero-list">
                                {state.heroPrograms.map(({speaker, programs}) => (
                                    <li className="card progress-hero-card" key={speaker}>
                                        <CharacterArt name={speaker} mood="happy" />
                                        <div>
                                            <h3>{messages.companions.crew[speaker].name}</h3>
                                            <ul className="progress-hero-program-list">
                                                {programs.map(program => (
                                                    <li key={program.id}>
                                                        <span>{program.title}</span>
                                                        <small>
                                                            {program.languages
                                                                .map(language => languageNames[language])
                                                                .join(', ')}
                                                        </small>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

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
                    {visitsCounted && <VisitorsLine />}
                </>
            )}
        </Page>
    );
}
