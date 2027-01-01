import {useEffect, useState} from 'react';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {Icon} from '../../components/Icon';
import {LoadingState, Page, PageHeader, StateCard} from '../../components/Page';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import type {Bookmark, ProgressDatabase} from '../../infrastructure/progress/database';
import {resolveBookmarkItems, type BookmarkListItem} from './bookmark-page-model';
import type {CourseManifest, CoursePackage} from '../content/preview-content';
import type {ArticleCatalog, ArticleSummary} from '../knowledge/knowledge-catalog';
import './bookmarks-page.css';

type BookmarksState = {status: 'loading'} | {status: 'error'} | {status: 'ready'; items: BookmarkListItem[]};

async function loadPublishedCourses(): Promise<CoursePackage[]> {
    const manifestResponse = await fetch('/api/v1/courses');
    if (!manifestResponse.ok) throw new Error('Course catalog request failed.');
    const manifest = (await manifestResponse.json()) as CourseManifest;
    const publishedCourses = manifest.courses.filter(course => course.availability !== 'in-preparation');
    return Promise.all(
        publishedCourses.map(async course => {
            const response = await fetch('/api/v1/courses/' + encodeURIComponent(course.id));
            if (!response.ok) throw new Error('Course package request failed.');
            return (await response.json()) as CoursePackage;
        }),
    );
}

async function loadArticleSummaries(): Promise<ArticleSummary[]> {
    try {
        const response = await fetch('/api/v1/articles');
        if (!response.ok) return [];
        const catalog = (await response.json()) as ArticleCatalog;
        return catalog.articles;
    } catch {
        return [];
    }
}

async function loadBookmarks(database: ProgressDatabase): Promise<BookmarkListItem[]> {
    const bookmarks: Bookmark[] = await database.bookmarks.orderBy('createdAt').toArray();
    if (bookmarks.length === 0) return [];

    const needsCourses = bookmarks.some(({targetType}) => targetType !== 'article');
    const needsArticles = bookmarks.some(({targetType}) => targetType === 'article');
    const [courses, articles] = await Promise.all([
        needsCourses ? loadPublishedCourses() : Promise.resolve([] as CoursePackage[]),
        needsArticles ? loadArticleSummaries() : Promise.resolve([] as ArticleSummary[]),
    ]);

    return resolveBookmarkItems(bookmarks, courses, articles);
}

export function BookmarksPage() {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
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
    }, [database, retry, progressRevision]);

    return (
        <Page className="bookmarks-page" crumbs={[{label: messages.bookmarks.title}]}>
            <PageHeader
                eyebrow={messages.bookmarks.eyebrow}
                title={messages.bookmarks.title}
                description={messages.bookmarks.localNote}
                character="iona"
            />

            {state.status === 'loading' ? (
                <LoadingState label={messages.bookmarks.loading} />
            ) : state.status === 'error' ? (
                <StateCard icon="bookmark" role="alert" title={<p>{messages.bookmarks.loadError}</p>}>
                    <Button onClick={() => setRetry(value => value + 1)}>{messages.bookmarks.retry}</Button>
                </StateCard>
            ) : state.items.length === 0 ? (
                <StateCard icon="bookmark" title={<h2>{messages.bookmarks.emptyTitle}</h2>}>
                    <p>{messages.bookmarks.emptyDescription}</p>
                    <a className="button-primary" href="/learn">
                        {messages.bookmarks.courseCatalog}
                    </a>
                </StateCard>
            ) : (
                <ul className="bookmarks-list">
                    {state.items.map(item => (
                        <li
                            className={'card' + (item.href ? ' card-link' : '')}
                            key={`${item.targetType}:${item.targetId}`}
                        >
                            <span className="icon-tile">
                                <Icon name={item.targetType === 'exercise' ? 'code' : 'book'} size={22} />
                            </span>
                            <div>
                                <p className="page-eyebrow">{item.typeLabel}</p>
                                <h2>{item.href ? <a href={item.href}>{item.title}</a> : item.title}</h2>
                                <p>{item.detail}</p>
                            </div>
                            {item.href ? (
                                <Icon name="arrow" size={18} />
                            ) : (
                                <span className="badge">{messages.bookmarks.unavailable}</span>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </Page>
    );
}
