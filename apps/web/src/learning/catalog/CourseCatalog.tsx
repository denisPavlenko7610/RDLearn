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
    // Courses outside the directions have no other way in, so the whole list is visible before a search.
    const matches = search
        ? courses.filter(({id, title, description}) =>
            `${title} ${description} ${id}`.toLocaleLowerCase('ru').includes(search))
        : courses.filter(({availability}) => availability !== 'in-preparation');

    useEffect(() => {
        document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }, []);

    return (
        <Page className="course-catalog" crumbs={[{label: text.title}]}>
            <PageHeader title={text.title} description={text.description} character="mira" />
            {tracks.length > 0 && <CourseTracks tracks={tracks} courses={courses} />}
            <details className="card practice-tasks">
                <summary>{text.individualCourses}</summary>
                <div className="catalog-filters">
                    <label>
                        {text.searchCourses}
                        <input type="search" value={query} onChange={event => setQuery(event.target.value)} />
                    </label>
                </div>
                {matches.length > 0 ? (
                    <ul className="course-list">
                        {matches.map(course => (
                            <li key={course.id}>
                                {course.availability === 'in-preparation' ? (
                                    <>{course.title} <span>{text.inPreparation}</span></>
                                ) : (
                                    <>
                                        <a href={'/learn/' + course.id}>{course.title}</a>
                                        <span>{course.description}</span>
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                ) : <p role="status">{text.noCourses}</p>}
            </details>
        </Page>
    );
}
