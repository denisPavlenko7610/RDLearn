import {useState} from 'react';
import {Icon} from '../../components/Icon';
import {Page, PageHeader, StateCard} from '../../components/Page';
import {Button, TextInput} from '../../components/ui';
import {currentLocale, messages} from '../../locales/index.ts';
import type {CourseManifest} from '../content/preview-content';
import {CourseTracks} from './CourseTracks';
import './course-catalog.css';

export function CourseCatalog({courses, tracks}: Pick<CourseManifest, 'courses' | 'tracks'>) {
    const [search, setSearch] = useState('');
    const [availability, setAvailability] = useState('all');
    const query = search.trim().toLocaleLowerCase(currentLocale);
    const filteredCourses = courses.filter(
        course =>
            (availability === 'all' || course.availability === availability) &&
            (course.title.toLocaleLowerCase(currentLocale).includes(query) ||
                course.description.toLocaleLowerCase(currentLocale).includes(query)),
    );

    function resetFilters() {
        setSearch('');
        setAvailability('all');
    }

    return (
        <Page className="course-catalog" crumbs={[{label: messages.courseCatalog.title}]}>
            <PageHeader
                title={messages.courseCatalog.title}
                description={messages.courseCatalog.description}
                character="mira"
            />
            <div className="catalog-filters">
                <label>
                    {messages.courseCatalog.search}
                    <TextInput type="search" value={search} onChange={event => setSearch(event.target.value)} />
                </label>
                <div>
                    <label htmlFor="course-availability">{messages.courseCatalog.availability}</label>
                    <select
                        id="course-availability"
                        value={availability}
                        onChange={event => setAvailability(event.target.value)}
                    >
                        <option value="all">{messages.courseCatalog.all}</option>
                        <option value="available">{messages.courseCatalog.available}</option>
                        <option value="preview">{messages.courseCatalog.preview}</option>
                        <option value="in-preparation">{messages.courseCatalog.inPreparation}</option>
                    </select>
                </div>
            </div>
            <p className="catalog-count" role="status">
                {messages.courseCatalog.found(filteredCourses.length)}
            </p>
            {filteredCourses.length ? (
                <ul className="catalog-list">
                    {filteredCourses.map(course => (
                        <li className="card" key={course.id}>
                            <div className="card-top">
                                <span className="icon-tile">
                                    <Icon name="book" size={22} />
                                </span>
                                <span className={'badge badge-' + course.availability}>
                                    {messages.home.availability[course.availability]}
                                </span>
                            </div>
                            <h2>{course.title}</h2>
                            <p>{course.description}</p>
                            <div className="card-actions">
                                {course.availability !== 'in-preparation' && (
                                    <a className="button-primary" href={'/learn/' + course.id}>
                                        {messages.courseCatalog.openCourse}
                                    </a>
                                )}
                                <a className="button-secondary" href="/practice">
                                    {messages.courseCatalog.openPractice}
                                </a>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <StateCard icon="search" title={<h2>{messages.courseCatalog.empty}</h2>}>
                    <Button onClick={resetFilters}>{messages.courseCatalog.resetFilters}</Button>
                </StateCard>
            )}
            {tracks && tracks.length > 0 && <CourseTracks tracks={tracks} courses={courses} />}
        </Page>
    );
}
