import {useEffect, useState} from 'react';
import {Page, PageHeader} from '../../components/Page';
import {messages} from '../../locales/index.ts';
import type {CourseManifest, PlannedCourse} from '../content/preview-content';
import {PlaceArt} from '../../components/companions/PlaceArt';
import {coursePlaces} from '../courses/places.ts';
import {CourseTracks} from './CourseTracks';
import {PlannedCourses, TechnologyCards} from './TechnologyCards';
import {LessonProgress} from './LessonProgress';
import {useCompletedLessons} from './useCompletedLessons';
import './course-catalog.css';

const text = messages.courseCatalog;

type CatalogProps = Pick<CourseManifest, 'courses' | 'tracks' | 'ladders' | 'planned'>;

export function CourseCatalog({courses, tracks = [], ladders = [], planned = []}: CatalogProps) {
    const [query, setQuery] = useState('');
    const {completed, failed} = useCompletedLessons();
    const search = query.trim().toLocaleLowerCase('ru');
    const suits = ({id, title, description = ''}: PlannedCourse) =>
        `${title} ${description} ${id}`.toLocaleLowerCase('ru').includes(search);
    const matches = courses.filter(suits);
    const plannedMatches = planned.filter(suits);

    useEffect(() => {
        document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }, []);

    return (
        <Page className="course-catalog" crumbs={[{label: text.title}]}>
            <PageHeader title={text.title} description={text.description} character="mira" />
            {failed && <p role="status">{messages.course.progressError}</p>}
            {tracks.length > 0 && <CourseTracks tracks={tracks} courses={courses} completed={completed} />}
            <section className="catalog-courses" aria-labelledby="individual-courses-title">
                <div className="catalog-courses-head">
                    <h2 id="individual-courses-title">{text.individualCourses}</h2>
                    <label>
                        {text.searchCourses}
                        <input type="search" value={query} onChange={event => setQuery(event.target.value)} />
                    </label>
                </div>
                {!search && <TechnologyCards ladders={ladders} planned={planned} completed={completed} />}
                {search && matches.length > 0 && (
                    <ul className="course-cards">
                        {matches.map(({id, title, description, lessonIds = []}) => (
                            <li className="card" key={id}>
                                {coursePlaces[id] && <PlaceArt place={coursePlaces[id]} lit={lessonIds.length > 0} />}
                                <h3>
                                    <a href={'/learn/' + id}>{title}</a>
                                </h3>
                                <p>{description}</p>
                                <LessonProgress lessonIds={lessonIds} completed={completed} />
                            </li>
                        ))}
                    </ul>
                )}
                {search && plannedMatches.length > 0 && (
                    <section className="technology-group" aria-labelledby="planned-matches-title">
                        <h3 id="planned-matches-title">{text.technology.planned(plannedMatches.length)}</h3>
                        <PlannedCourses courses={plannedMatches} />
                    </section>
                )}
                {search && matches.length + plannedMatches.length === 0 && <p role="status">{text.noCourses}</p>}
            </section>
        </Page>
    );
}
