import {Page, PageHeader, StateCard} from '../../components/Page';
import {BookmarkToggle} from '../bookmarks/BookmarkToggle';
import {LessonArticle} from '../lessons/LessonArticle';
import {ArticleComparisons} from '../lessons/activities/LessonCompare';
import {knowledgeMessages} from '../../locales/ru-knowledge.ts';
import {articleBodyMarkdown, articleOutline, type ArticleOutlineItem} from './knowledge-article-model.ts';
import type {ArticleDetail} from './knowledge-catalog.ts';
import '../lessons/lesson-page.css';
import './knowledge-article.css';

const text = knowledgeMessages;

function OutlineItems({items}: { items: ArticleOutlineItem[] }) {
    return (
        <ul>
            {items.map(item => (
                <li key={item.id}>
                    <a href={'#' + item.id}>{item.text}</a>
                    {item.children.length > 0 && <OutlineItems items={item.children}/>}
                </li>
            ))}
        </ul>
    );
}

function ArticleContents({markdown}: { markdown: string }) {
    const items = articleOutline(markdown);
    if (items.length === 0) return null;

    return (
        <nav className="lesson-toc knowledge-article-toc" aria-label={text.contents}>
            <h2>{text.contents}</h2>
            <OutlineItems items={items}/>
        </nav>
    );
}

export function KnowledgeArticlePage({article}: { article: ArticleDetail }) {
    const bodyMarkdown = articleBodyMarkdown(article.markdown, article.title);
    const relatedExercises = article.relatedLessons.flatMap(lesson => lesson.exercises ?? []);

    return (
        <Page
            className="knowledge-article"
            documentTitle={`${article.title} — ${text.title} | RDLearn`}
            crumbs={[{label: text.title, href: '/knowledge'}, {label: article.title}]}
        >
            <PageHeader title={article.title} description={article.description}/>
            <div className="knowledge-article-toolbar">
                <BookmarkToggle targetType="article" targetId={article.id}/>
                <p>{text.verifiedVersion(article.verifiedVersion)}</p>
            </div>
            <aside className="knowledge-article-aside">
                <ArticleContents markdown={bodyMarkdown}/>
            </aside>
            <article className="knowledge-article-body">
                <ArticleComparisons key={article.id}>
                    <LessonArticle markdown={bodyMarkdown}/>
                </ArticleComparisons>
            </article>
            {article.relatedLessons.length > 0 && (
                <section className="knowledge-article-section">
                    <h2>{text.relatedLessons}</h2>
                    <ul>
                        {article.relatedLessons.map(lesson => (
                            <li key={lesson.id}>
                                <a href={lesson.href}>{lesson.title}</a>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {relatedExercises.length > 0 && (
                <section className="knowledge-article-section">
                    <h2>{text.relatedExercises}</h2>
                    <ul>
                        {relatedExercises.map(exercise => (
                            <li key={exercise.id}>
                                <a href={exercise.href}>{exercise.title}</a>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {article.relatedArticles.length > 0 && (
                <section className="knowledge-article-section">
                    <h2>{text.relatedArticles}</h2>
                    <ul>
                        {article.relatedArticles.map(related => (
                            <li key={related.id}>
                                <a href={related.href}>{related.title}</a>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {article.sourceLinks.length > 0 && (
                <section className="knowledge-article-section">
                    <h2>{text.sources}</h2>
                    <ul>
                        {article.sourceLinks.map(source => (
                            <li key={source.url}>
                                <a href={source.url} target="_blank" rel="noreferrer">
                                    {source.label}
                                </a>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </Page>
    );
}

export function MissingKnowledgeArticle() {
    return (
        <Page className="knowledge-article-unavailable" crumbs={[{label: text.title, href: '/knowledge'}]}>
            <StateCard icon="search" role="status" title={<h1>{text.missingTitle}</h1>}>
                <p>{text.missingDescription}</p>
                <a className="button-primary" href="/knowledge">
                    {text.backToCatalog}
                </a>
            </StateCard>
        </Page>
    );
}