import {useEffect, useState} from 'react';
import {Page, PageHeader} from '../../components/Page';
import {messages} from '../../locales/index.ts';
import type {CourseManifest} from '../content/preview-content';
import {CourseTracks} from './CourseTracks';
import './course-catalog.css';

const text = messages.courseCatalog;

export function CourseCatalog({courses, tracks = []}: Pick<CourseManifest, 'courses' | 'tracks'>) {
    const [query, setQuery] = useState('');
    const search = query.trim().toLocaleLowerCase('ru');
    const matches = search
        ? courses.filter(({id, title, description}) =>
            `${title} ${description} ${id}`.toLocaleLowerCase('ru').includes(search))
        : [];

    useEffect(() => {
        document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }, []);

    return (
        <Page className="course-catalog" crumbs={[{label: text.title}]}>
            <PageHeader title={text.title} description={text.description} character="mira" />
            {tracks.length > 0 && <CourseTracks tracks={tracks} courses={courses} />}
            <details className="practice-tasks">
                <summary>{text.individualCourses}</summary>
                <div className="catalog-filters">
                    <label>
                        {text.searchCourses}
                        <input type="search" value={query} onChange={event => setQuery(event.target.value)} />
                    </label>
                </div>
                {search && (matches.length > 0 ? (
                    <ul className="catalog-count">
                        {matches.map(course => (
                            <li key={course.id}>
                                {course.availability === 'in-preparation' ? (
                                    <>{course.title} <span>{text.inPreparation}</span></>
                                ) : (
                                    <a href={'/learn/' + course.id}>{course.title}</a>
                                )}
                            </li>
                        ))}
                    </ul>
                ) : <p role="status">{text.noCourses}</p>)}
            </details>
        </Page>
    );
}
