import {useEffect, useState} from 'react';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {Icon} from '../../components/Icon';
import {LoadingState, Page, PageHeader, StateCard} from '../../components/Page';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import type {ProgressDatabase} from '../../infrastructure/progress/database';
import {summarizeProgress, type ProgressSummary} from './progress-summary';
import {SkillList} from './SkillList';
import './progress-page.css';

type ProgressState = {status: 'loading'} | {status: 'error'} | {status: 'ready'; summary: ProgressSummary};

async function loadProgress(database: ProgressDatabase): Promise<ProgressSummary> {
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
    return summarizeProgress(lessons, attempts, events);
}

export function ProgressPage() {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const [state, setState] = useState<ProgressState>({status: 'loading'});
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let active = true;
        setState({status: 'loading'});
        void loadProgress(database)
            .then(summary => {
                if (active) setState({status: 'ready', summary});
            })
            .catch(() => {
                if (active) setState({status: 'error'});
            });
        return () => {
            active = false;
        };
    }, [database, retry, progressRevision]);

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

                    <p className="progress-page-note">
                        {messages.progress.dataNote} <a href="/settings">{messages.progress.settingsPage}</a>.
                    </p>
                </>
            )}
        </Page>
    );
}
