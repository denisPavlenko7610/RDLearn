import {LoadingState, Page, PageHeader} from '../../components/Page';
import {Icon} from '../../components/Icon';
import {MissingContent} from '../../components/ContentRoute';
import {messages} from '../../locales/index.ts';
import type {CourseManifest} from '../content/preview-content';
import {courseGuide} from '../story/course-guide';
import type {LevelView} from '../courses/levels';
import {useLadders} from '../courses/useLadders';
import {LessonProgress} from './LessonProgress';
import {useCompletedLessons} from './useCompletedLessons';
import './direction-card.css';
import './technology.css';

const text = messages.courseCatalog.technology;

interface StopProps {
    level: LevelView;
    lessonIds: readonly string[];
    completed?: ReadonlySet<string>;
}

function LevelStop({level, lessonIds, completed}: StopProps) {
    const {number, title, description, topics, href, courseId, state} = level;
    return (
        <li data-state={state}>
            <span className="direction-marker" aria-hidden="true">
                {state === 'done' ? <Icon name="check" size={18} /> : number}
            </span>
            <div className="direction-stop">
                <h2 className="direction-title">{messages.levels.name(number, title)}</h2>
                <p>{description}</p>
                {topics.length > 0 && (
                    <ul className="technology-topics">
                        {topics.map(topic => (
                            <li key={topic}>{topic}</li>
                        ))}
                    </ul>
                )}
                <LessonProgress lessonIds={lessonIds} completed={completed} />
                {state === 'soon' && <p>{text.soon}</p>}
                {state === 'locked' && <p>{messages.levels.states.locked}</p>}
                {href && (
                    <div className="direction-actions">
                        {state === 'locked' ? (
                            <a className="button-secondary" href={`/learn/${courseId}?free=1`}>
                                {messages.levels.lock.unlock}
                            </a>
                        ) : (
                            <a className="button-primary" href={href} aria-label={text.openLevel(number, title)}>
                                {text.open}
                            </a>
                        )}
                    </div>
                )}
            </div>
        </li>
    );
}

/** One technology with all its levels, from the first program to the engineer's decisions. */
export function TechnologyPage({id, ladders = []}: Pick<CourseManifest, 'ladders'> & {id: string}) {
    const ladder = ladders.find(candidate => candidate.id === id);
    const view = useLadders({ladderId: id});
    const {completed} = useCompletedLessons();
    if (!ladder) return <MissingContent />;
    const firstCourse = ladder.levels.find(({courseId}) => courseId)?.courseId;
    const levels = view.status === 'ready' ? view.ladders[0]?.levels : undefined;
    return (
        <Page crumbs={[{label: messages.courseCatalog.title, href: '/learn'}, {label: ladder.title}]}>
            <PageHeader
                eyebrow={text.eyebrow(ladder.levels.length)}
                title={ladder.title}
                description={ladder.description}
                character={(firstCourse && courseGuide(firstCourse)) || 'mira'}
            />
            <section className="card direction-map">
                {view.status === 'loading' && <LoadingState label={messages.levels.loading} />}
                {view.status === 'error' && <p role="alert">{messages.course.progressError}</p>}
                {levels && (
                    <ol className="direction-route">
                        {levels.map((level, index) => (
                            <LevelStop
                                key={level.number}
                                level={level}
                                lessonIds={ladder.levels[index].lessonIds ?? []}
                                completed={completed}
                            />
                        ))}
                    </ol>
                )}
            </section>
        </Page>
    );
}
