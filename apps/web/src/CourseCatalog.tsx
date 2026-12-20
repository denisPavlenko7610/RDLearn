import {useState} from 'react';
import course from '../../../content/courses/csharp/basic/course.json';
import './course-catalog.css';

type Availability = 'available' | 'in-preparation';
type Course = {id: string; title: string; description: string; availability: Availability};

const courses: Course[] = [{
    id: course.id,
    title: course.title,
    description: 'Первый вывод, переменные, условия, циклы, методы и классы на C#.',
    availability: 'in-preparation',
}];

export function CourseCatalog({previewHref}: {previewHref?: string}) {
    const [search, setSearch] = useState('');
    const [availability, setAvailability] = useState('all');
    const query = search.trim().toLocaleLowerCase('ru');
    const filteredCourses = courses.filter(course =>
        (availability === 'all' || course.availability === availability) &&
        (course.title.toLocaleLowerCase('ru').includes(query) ||
            course.description.toLocaleLowerCase('ru').includes(query)),
    );

    function resetFilters() {
        setSearch('');
        setAvailability('all');
    }

    return (
        <main className="course-catalog">
            <nav aria-label="Навигация">
                <a href="/">Лаборатория</a>
            </nav>
            <h1>Каталог курсов</h1>
            <div className="catalog-filters">
                <label>
                    Поиск по курсам
                    <input type="search" value={search} onChange={event => setSearch(event.target.value)} />
                </label>
                <div className="catalog-filter">
                    <label htmlFor="course-availability">Доступность</label>
                    <select id="course-availability" value={availability} onChange={event => setAvailability(event.target.value)}>
                        <option value="all">Все курсы</option>
                        <option value="available">Доступные</option>
                        <option value="in-preparation">В подготовке</option>
                    </select>
                </div>
            </div>
            <p role="status">Найдено курсов: {filteredCourses.length}</p>
            {filteredCourses.length ? (
                <ul className="catalog-list">
                    {filteredCourses.map(course => (
                        <li className="panel catalog-card" key={course.id}>
                            <p className="catalog-availability">
                                {course.availability === 'available' ? 'Доступен' : 'В подготовке'}
                            </p>
                            <h2>{course.title}</h2>
                            <p>{course.description}</p>
                            {previewHref && <a href={previewHref}>Открыть предпросмотр урока</a>}
                            <a href="/practice">Открыть лабораторию C#</a>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="panel catalog-card">
                    <h2>Курсы не найдены</h2>
                    <button className="button-secondary" onClick={resetFilters}>Сбросить фильтры</button>
                </div>
            )}
        </main>
    );
}
