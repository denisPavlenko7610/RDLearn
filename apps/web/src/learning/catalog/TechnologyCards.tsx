import {PlaceArt} from '../../components/companions/PlaceArt';
import {messages} from '../../locales/index.ts';
import type {LevelLadder, PlannedCourse, PreviewLevel} from '../content/preview-content';
import {coursePlaces} from '../courses/places.ts';
import {LessonProgress} from './LessonProgress';
import './technology.css';

const text = messages.courseCatalog.technology;
const categories = [
    'start',
    'languages',
    'web',
    'games',
    'mobile',
    'data',
    'systems',
    'foundation',
    'tools',
    'projects',
    'interviews',
] as const;

/** Every level is a cell: a ready one fills with the finished lessons, a planned one is only outlined. */
function LevelCells({levels, completed}: {levels: PreviewLevel[]; completed?: ReadonlySet<string>}) {
    return (
        <ul className="technology-levels">
            {levels.map(({title, lessonIds}, index) => (
                <li key={index} data-soon={!lessonIds || undefined}>
                    <span>{title}</span>
                    {lessonIds && (
                        <progress
                            aria-label={title}
                            max={lessonIds.length}
                            value={lessonIds.filter(id => completed?.has(id)).length}
                        />
                    )}
                </li>
            ))}
        </ul>
    );
}

function TechnologyCard({ladder, completed}: {ladder: LevelLadder; completed?: ReadonlySet<string>}) {
    const {id, title, description, levels} = ladder;
    const ready = levels.filter(({courseId}) => courseId);
    const place = ready[0]?.courseId && coursePlaces[ready[0].courseId];
    return (
        <li className="card technology-card">
            {place && <PlaceArt place={place} lit />}
            <h4>
                <a href={'/courses/' + id}>{title}</a>
            </h4>
            <p>{description}</p>
            <div className="technology-foot">
                {levels.length > 1 && <LevelCells levels={levels} completed={completed} />}
                <LessonProgress
                    lessonIds={ready.flatMap(({lessonIds = []}) => lessonIds)}
                    completed={completed}
                    bar={levels.length === 1}
                />
            </div>
        </li>
    );
}

/** Technologies that have no lessons yet. */
export function PlannedCourses({courses}: {courses: PlannedCourse[]}) {
    return (
        <ul className="technology-planned">
            {courses.map(({id, title, description}) => (
                <li key={id}>
                    {coursePlaces[id] && <PlaceArt place={coursePlaces[id]} />}
                    <strong>{title}</strong>
                    {description && <p>{description}</p>}
                </li>
            ))}
        </ul>
    );
}

interface TechnologyCardsProps {
    ladders: LevelLadder[];
    planned: PlannedCourse[];
    completed?: ReadonlySet<string>;
}

/** One card for a technology: its courses are the levels inside. The ones in progress wait below, folded. */
export function TechnologyCards({ladders, planned, completed}: TechnologyCardsProps) {
    return categories.map(category => {
        const ready = ladders.filter(ladder => ladder.category === category);
        const soon = planned.filter(course => course.category === category);
        return (
            ready.length + soon.length > 0 && (
                <section key={category} className="technology-group" aria-labelledby={'courses-' + category}>
                    <h3 id={'courses-' + category}>{text.categories[category]}</h3>
                    {ready.length > 0 && (
                        <ul className="technology-grid">
                            {ready.map(ladder => (
                                <TechnologyCard key={ladder.id} ladder={ladder} completed={completed} />
                            ))}
                        </ul>
                    )}
                    {soon.length > 0 && (
                        <details className="technology-soon">
                            <summary>{text.planned(soon.length)}</summary>
                            <PlannedCourses courses={soon} />
                        </details>
                    )}
                </section>
            )
        );
    });
}
