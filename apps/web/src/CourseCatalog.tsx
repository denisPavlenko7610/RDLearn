import {useState} from 'react';
import {Button, TextInput} from './components/ui';
import {currentLocale, messages} from './locales/index.ts';
import type {CoursePreview} from './learning/preview-content';
import './course-catalog.css';

export function CourseCatalog({courses}: {courses: CoursePreview[]}) {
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
        <main className="course-catalog">
            <nav aria-label={messages.courseCatalog.navigation}>
                <a href="/">{messages.app.home}</a>
            </nav>
            <h1>{messages.courseCatalog.title}</h1>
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
            <p role="status">{messages.courseCatalog.found(filteredCourses.length)}</p>
            {filteredCourses.length ? (
                <ul className="catalog-list">
                    {filteredCourses.map(course => (
                        <li className="panel catalog-card" key={course.id}>
                            <p className="catalog-availability">{messages.home.availability[course.availability]}</p>
                            <h2>{course.title}</h2>
                            <p>{course.description}</p>
                            {course.availability !== 'in-preparation' && (
                                <a href={'/learn/' + course.id}>{messages.courseCatalog.openCourse}</a>
                            )}
                            <a href="/practice">{messages.courseCatalog.openPractice}</a>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="panel catalog-card">
                    <h2>{messages.courseCatalog.empty}</h2>
                    <Button onClick={resetFilters}>{messages.courseCatalog.resetFilters}</Button>
                </div>
            )}
        </main>
    );
}
