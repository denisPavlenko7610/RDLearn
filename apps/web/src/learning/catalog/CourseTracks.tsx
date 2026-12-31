import {PlaceArt} from '../../components/companions/PlaceArt';
import {messages} from '../../locales/index.ts';
import type {CoursePreview, TrackPreview} from '../content/preview-content';
import {directionPlaces} from '../courses/places.ts';
import {coursesOfBranches, lessonsOfCourses, readBranches} from './branches';
import {JobDemand} from './JobDemand';
import {useJobDemand} from './useJobDemand';
import {demandScores, vacancyScores} from './demand-scores';
import {LessonProgress} from './LessonProgress';
import './direction-card.css';

const text = messages.courseCatalog.direction;

interface CardsProps {
    tracks: TrackPreview[];
    courses: CoursePreview[];
    completed?: ReadonlySet<string>;
}

function DirectionCards({
    tracks,
    courses,
    completed,
    vacancies,
    scores,
}: CardsProps & {vacancies: ReadonlyMap<string, number>; scores: ReadonlyMap<string, number>}) {
    return (
        <ul className="direction-grid">
            {tracks.map(track => {
                const nodes = coursesOfBranches(track, readBranches(track));
                return (
                    <li key={track.id} className="card direction-card" data-start={track.start || undefined}>
                        {directionPlaces[track.id] && <PlaceArt place={directionPlaces[track.id]} lit />}
                        {track.start && <span className="badge badge-available">{text.start}</span>}
                        <h3>
                            <a href={'/directions/' + track.id}>{track.title}</a>
                        </h3>
                        {track.description && <p>{track.description}</p>}
                        {!track.start && (
                            <JobDemand score={scores.get(track.id)} vacancyScore={vacancies.get(track.id)} />
                        )}
                        <div className="direction-foot">
                            <p className="direction-facts">
                                {text.ready(nodes.filter(({hasPackage}) => hasPackage).length, nodes.length)}
                            </p>
                            <LessonProgress lessonIds={lessonsOfCourses(nodes, courses)} completed={completed} />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}

/** Directions by the field of work. The road map of each opens on its own page. */
export function CourseTracks({tracks, ...rest}: CardsProps) {
    const snapshot = useJobDemand();
    const vacancies = vacancyScores(snapshot);
    const scores = demandScores(snapshot?.competition);
    const groups = [
        {id: 'start', title: text.categories.start, tracks: tracks.filter(({start}) => start)},
        ...(['web', 'games', 'mobile', 'data', 'systems', 'operations', 'career'] as const).map(id => ({
            id,
            title: text.categories[id],
            tracks: tracks.filter(({category, start}) => !start && category === id),
        })),
    ];
    return groups.map(
        ({id, title, tracks}) =>
            tracks.length > 0 && (
                <section key={id} className="catalog-tracks" aria-labelledby={'directions-' + id}>
                    <h2 id={'directions-' + id}>{title}</h2>
                    <DirectionCards tracks={tracks} {...rest} vacancies={vacancies} scores={scores} />
                </section>
            ),
    );
}
