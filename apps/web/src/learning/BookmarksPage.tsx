import {useEffect, useState} from 'react';
import {useProgressDatabase} from '../progress-provider';
import {messages} from '../locales/index.ts';
import type {Bookmark, ProgressDatabase} from '../infrastructure/progress/database';
import {resolveBookmarkItems, type BookmarkListItem} from './bookmark-page-model';
import type {CourseManifest, CoursePackage} from './preview-content';
import './bookmarks-page.css';

type BookmarksState = {status: 'loading'} | {status: 'error'} | {status: 'ready'; items: BookmarkListItem[]};

async function loadBookmarks(database: ProgressDatabase): Promise<BookmarkListItem[]> {
    const bookmarks: Bookmark[] = await database.bookmarks.orderBy('createdAt').toArray();
    if (bookmarks.length === 0) return [];

    const manifestResponse = await fetch('/content/courses.json');
    if (!manifestResponse.ok) throw new Error('Course catalog request failed.');
    const manifest = (await manifestResponse.json()) as CourseManifest;
    const publishedCourses = manifest.courses.filter(course => course.availability !== 'in-preparation');
    const courses = await Promise.all(
        publishedCourses.map(async course => {
            const response = await fetch('/content/courses/' + encodeURIComponent(course.id) + '.json');
            if (!response.ok) throw new Error('Course package request failed.');
            return (await response.json()) as CoursePackage;
        }),
    );

    return resolveBookmarkItems(bookmarks, courses);
}

export function BookmarksPage() {
    const database = useProgressDatabase();
    const [state, setState] = useState<BookmarksState>({status: 'loading'});
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let active = true;
        setState({status: 'loading'});
        void loadBookmarks(database)
            .then(items => {
                if (active) setState({status: 'ready', items});
            })
            .catch(() => {
                if (active) setState({status: 'error'});
            });
        return () => {
            active = false;
        };
    }, [database, retry]);

    return (
        <main className="bookmarks-page">
            <header className="bookmarks-page-header">
                <div>
                    <p className="bookmarks-page-eyebrow">{messages.bookmarks.eyebrow}</p>
                    <h1>{messages.bookmarks.title}</h1>
                    <p>{messages.bookmarks.localNote}</p>
                </div>
                <a href="/">{messages.progress.homePage}</a>
            </header>

            {state.status === 'loading' ? (
                <p className="bookmarks-page-message" role="status">
                    {messages.bookmarks.loading}
                </p>
            ) : state.status === 'error' ? (
                <section className="bookmarks-page-message" role="alert">
                    <p>{messages.bookmarks.loadError}</p>
                    <button type="button" onClick={() => setRetry(value => value + 1)}>
                        {messages.bookmarks.retry}
                    </button>
                </section>
            ) : state.items.length === 0 ? (
                <section className="bookmarks-empty">
                    <h2>{messages.bookmarks.emptyTitle}</h2>
                    <p>{messages.bookmarks.emptyDescription}</p>
                    <a href="/learn">{messages.bookmarks.courseCatalog}</a>
                </section>
            ) : (
                <ul className="bookmarks-list">
                    {state.items.map(item => (
                        <li key={`${item.targetType}:${item.targetId}`}>
                            <p className="bookmarks-item-type">{item.typeLabel}</p>
                            <h2>{item.href ? <a href={item.href}>{item.title}</a> : item.title}</h2>
                            <p>{item.detail}</p>
                            {!item.href && (
                                <span className="bookmarks-item-unavailable">{messages.bookmarks.unavailable}</span>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </main>
    );
}
