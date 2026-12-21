import {useState} from 'react';
import type {CourseSummary} from './learning/preview-content';
import './course-catalog.css';

const labels = {available: 'Доступен', preview: 'Предпросмотр', 'in-preparation': 'В подготовке'};

export function CourseCatalog({courses}: {courses: CourseSummary[]}) {
    const [search, setSearch] = useState('');
    const [availability, setAvailability] = useState('all');
    const query = search.trim().toLocaleLowerCase('ru');
    const filtered = courses.filter(course =>
        (availability === 'all' || course.availability === availability) &&
        (course.title.toLocaleLowerCase('ru').includes(query) ||
            course.description.toLocaleLowerCase('ru').includes(query)),
    );

    return (
        <main className="course-catalog">
            <nav aria-label="Навигация"><a href="/">Лаборатория</a></nav>
            <h1>Каталог курсов</h1>
            <div className="catalog-filters">
                <label>Поиск по курсам<input type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>
                <div>
                    <label htmlFor="course-availability">Доступность</label>
                    <select id="course-availability" value={availability} onChange={event => setAvailability(event.target.value)}>
                        <option value="all">Все курсы</option>
                        <option value="available">Доступные</option>
                        <option value="preview">Предпросмотр</option>
                        <option value="in-preparation">В подготовке</option>
                    </select>
                </div>
            </div>
            <p role="status">Найдено курсов: {filtered.length}</p>
            {filtered.length ? (
                <ul className="catalog-list">
                    {filtered.map(course => (
                        <li className="panel catalog-card" key={course.id}>
                            <p className="catalog-availability">{labels[course.availability]}</p>
                            <h2>{course.title}</h2>
                            <p>{course.description}</p>
                            {course.availability !== 'in-preparation' && <a href={'/learn/' + course.id}>Открыть курс</a>}
                            <a href="/practice">Открыть лабораторию C#</a>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="panel catalog-card">
                    <h2>Курсы не найдены</h2>
                    <button className="button-secondary" onClick={() => {
                        setSearch('');
                        setAvailability('all');
                    }}>Сбросить фильтры</button>
                </div>
            )}
        </main>
    );
}
