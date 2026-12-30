import {PlaceArt} from '../../components/companions/PlaceArt';
import {messages} from '../../locales/index.ts';
import type {LevelLadder, PreviewLevel} from '../content/preview-content';
import {coursePlaces} from '../courses/places.ts';
import {LessonProgress} from './LessonProgress';
import './technology.css';

const text = messages.courseCatalog.technology;
const categories = ['start', 'languages', 'web', 'games', 'data', 'foundation', 'tools', 'projects', 'interviews'] as const;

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

/** One card for a technology: its courses are the levels inside. */
export function TechnologyCards({ladders, completed}: {ladders: LevelLadder[]; completed?: ReadonlySet<string>}) {
    return categories.map(category => {
        const group = ladders.filter(ladder => ladder.category === category);
        return (
            group.length > 0 && (
                <section key={category} className="technology-group" aria-labelledby={'courses-' + category}>
                    <h3 id={'courses-' + category}>{text.categories[category]}</h3>
                    <ul className="technology-grid">
                        {group.map(ladder => (
                            <TechnologyCard key={ladder.id} ladder={ladder} completed={completed} />
                        ))}
                    </ul>
                </section>
            )
        );
    });
}
