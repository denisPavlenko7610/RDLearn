import {useState} from 'react';
import {Page, PageHeader, StateCard} from '../../components/Page';
import {knowledgeMessages} from '../../locales/ru-knowledge.ts';
import {
    articleCategories,
    articleCategoryLabel,
    filterArticleSummaries,
    type ArticleSummary,
} from './knowledge-catalog';
import './knowledge-catalog.css';

const text = knowledgeMessages;

export function KnowledgeCatalog({articles}: {articles: ArticleSummary[]}) {
    const [category, setCategory] = useState('');
    const [query, setQuery] = useState('');
    const categories = articleCategories(articles, text.tagLabels);
    const filtered = filterArticleSummaries(articles, category, query);
    const filtersActive = category !== '' || query.trim() !== '';

    return (
        <Page className="knowledge-catalog" crumbs={[{label: text.title}]}>
            <PageHeader title={text.title} description={text.description} />
            {articles.length === 0 ? (
                <StateCard icon="book" role="status" title={<h2>{text.emptyTitle}</h2>}>
                    <p>{text.emptyDescription}</p>
                </StateCard>
            ) : (
                <>
                    <section className="knowledge-controls" aria-label={text.filtersLabel}>
                        <label>
                            {text.searchLabel}
                            <input
                                type="search"
                                value={query}
                                onChange={event => setQuery(event.target.value)}
                                placeholder={text.searchPlaceholder}
                            />
                        </label>
                        <label>
                            {text.categoryLabel}
                            <select value={category} onChange={event => setCategory(event.target.value)}>
                                <option value="">{text.allCategories}</option>
                                {categories.map(({id, label}) => (
                                    <option key={id} value={id}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </section>
                    {filtersActive && (
                        <button
                            type="button"
                            className="knowledge-reset"
                            onClick={() => {
                                setCategory('');
                                setQuery('');
                            }}
                        >
                            {text.clearFilters}
                        </button>
                    )}
                    {filtered.length > 0 ? (
                        <ul className="knowledge-cards">
                            {filtered.map(article => (
                                <li className="card" key={article.id}>
                                    <h2>
                                        <a href={'/knowledge/' + encodeURIComponent(article.slug)}>{article.title}</a>
                                    </h2>
                                    <p>{article.description}</p>
                                    <ul aria-label={text.categoriesLabel}>
                                        {article.tags.map(tag => (
                                            <li key={tag}>
                                                {categories.find(item => item.id === tag)?.label ??
                                                    articleCategoryLabel(tag, text.tagLabels)}
                                            </li>
                                        ))}
                                    </ul>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <StateCard icon="search" role="status" title={<h2>{text.noResultsTitle}</h2>}>
                            <p>{text.noResultsDescription}</p>
                        </StateCard>
                    )}
                </>
            )}
        </Page>
    );
}
