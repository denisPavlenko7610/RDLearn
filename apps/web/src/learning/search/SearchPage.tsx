import {useDeferredValue, useEffect, useMemo, useState} from 'react';
import {LoadingState, Page, PageHeader, StateCard} from '../../components/Page';
import {messages} from '../../locales/index.ts';
import {searchMessages} from '../../locales/ru-search.ts';
import {isLessonSubjectId, subjectName} from '../technologies';
import {
    filterSearchItems,
    searchContent,
    type SearchFilters,
    type SearchItem,
    type SearchItemType,
} from './search-model';
import {loadSearchCatalog} from './search-catalog';
import './search-page.css';

const text = searchMessages;
type Catalog = Awaited<ReturnType<typeof loadSearchCatalog>>;
let indexRequest: Promise<Catalog> | undefined;

function loadSearchIndex() {
    return (indexRequest ??= loadSearchCatalog().catch(error => {
        indexRequest = undefined;
        throw error;
    }));
}

function readQuery(): string {
    return typeof window === 'undefined' ? '' : (new URLSearchParams(window.location.search).get('q') ?? '');
}

export function SearchPage() {
    const [query, setQuery] = useState(readQuery);
    const [index, setIndex] = useState<Catalog>();
    const [items, setItems] = useState<SearchItem[]>([]);
    const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'ready'>('idle');
    const [retry, setRetry] = useState(0);
    const [filters, setFilters] = useState<SearchFilters>({});
    const deferredQuery = useDeferredValue(query);
    const hasFilters = Boolean(filters.type || filters.language || filters.version);
    const hasCriteria = Boolean(query.trim() || hasFilters);
    const languageOptions = useMemo(() => {
        if (!index) return [];
        const values = index.items.flatMap(item => [item.language, ...(item.languages ?? [])]);
        return [...new Set(values.filter((language): language is string => Boolean(language)))].sort((left, right) =>
            left.localeCompare(right),
        );
    }, [index]);
    const versionOptions = useMemo(() => {
        if (!index) return [];
        const values = index.items.map(item => item.version);
        return [...new Set(values.filter((version): version is string => Boolean(version)))].sort((left, right) =>
            left.localeCompare(right, undefined, {numeric: true}),
        );
    }, [index]);
    const results = useMemo(() => {
        if (!index) return [];
        const hasQuery = deferredQuery.trim().length > 0;
        if (!hasQuery && !hasFilters) return [];
        const matches = hasQuery ? searchContent(items, deferredQuery) : items;
        return filterSearchItems(matches, filters).slice(0, 40);
    }, [index, items, deferredQuery, filters, hasFilters]);

    useEffect(() => {
        const url = new URL(window.location.href);
        if (query.trim()) url.searchParams.set('q', query);
        else url.searchParams.delete('q');
        window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
    }, [query]);

    useEffect(() => {
        if (!hasCriteria) {
            setStatus('idle');
            return;
        }
        let current = true;
        if (!index) {
            setStatus('loading');
            void loadSearchIndex()
                .then(loaded => {
                    if (!current) return;
                    setItems(loaded.items);
                    setIndex(loaded);
                })
                .catch(() => {
                    if (current) setStatus('error');
                });
            return () => {
                current = false;
            };
        }
        // Title and alias hits outrank every body match. A full page of them is already final.
        if (
            !query.trim() ||
            !index.needsText(items, filters) ||
            (items === index.items && results.length === 40 && query === deferredQuery)
        ) {
            setStatus('ready');
            return;
        }
        setStatus('loading');
        const timer = window.setTimeout(() => {
            void index
                .withText(items, filters)
                .then(loaded => {
                    if (current) setItems(loaded);
                })
                .catch(() => {
                    if (current) setStatus('error');
                });
        }, 300);
        return () => {
            current = false;
            window.clearTimeout(timer);
        };
    }, [query, deferredQuery, results.length, hasCriteria, index, items, filters, retry]);

    return (
        <Page className="site-search" crumbs={[{label: messages.shell.overview, href: '/'}, {label: text.title}]}>
            <PageHeader title={text.title} description={text.description} />
            <form
                className="site-search-form"
                role="search"
                aria-label={text.title}
                onSubmit={event => event.preventDefault()}
            >
                <label htmlFor="site-search-query">{text.inputLabel}</label>
                <input
                    id="site-search-query"
                    type="search"
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                    placeholder={text.placeholder}
                    autoComplete="off"
                />
            </form>
            {index && (
                <fieldset className="site-search-filters">
                    <legend>{text.filtersLabel}</legend>
                    <label>
                        {text.typeFilterLabel}
                        <select
                            value={filters.type ?? ''}
                            onChange={event =>
                                setFilters(current => ({
                                    ...current,
                                    type: (event.target.value || undefined) as SearchItemType | undefined,
                                }))
                            }
                        >
                            <option value="">{text.allTypes}</option>
                            {Object.entries(text.typeLabels).map(([type, label]) => (
                                <option key={type} value={type}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label>
                        {text.languageFilterLabel}
                        <select
                            value={filters.language ?? ''}
                            onChange={event =>
                                setFilters(current => ({
                                    ...current,
                                    language: event.target.value || undefined,
                                }))
                            }
                        >
                            <option value="">{text.allLanguages}</option>
                            {languageOptions.map(language => (
                                <option key={language} value={language}>
                                    {isLessonSubjectId(language) ? subjectName(language) : language}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label>
                        {text.versionFilterLabel}
                        <select
                            value={filters.version ?? ''}
                            onChange={event =>
                                setFilters(current => ({
                                    ...current,
                                    version: event.target.value || undefined,
                                }))
                            }
                            disabled={versionOptions.length === 0}
                        >
                            <option value="">{text.allVersions}</option>
                            {versionOptions.map(version => (
                                <option key={version} value={version}>
                                    {version}
                                </option>
                            ))}
                        </select>
                    </label>
                    {hasFilters && (
                        <button type="button" className="button-secondary" onClick={() => setFilters({})}>
                            {text.clearFilters}
                        </button>
                    )}
                </fieldset>
            )}
            <div className="site-search-results" aria-live="polite">
                {!hasCriteria ? (
                    <StateCard icon="search" role="status" title={<h2>{text.startTitle}</h2>}>
                        <p>{text.startDescription}</p>
                    </StateCard>
                ) : status === 'error' ? (
                    <StateCard icon="search" role="alert" title={<h2>{text.loadErrorTitle}</h2>}>
                        <p>{text.loadErrorDescription}</p>
                        <button type="button" className="button-secondary" onClick={() => setRetry(value => value + 1)}>
                            {text.retry}
                        </button>
                    </StateCard>
                ) : results.length > 0 ? (
                    <ul className="site-search-list">
                        {results.map(item => (
                            <li className="card" key={`${item.type}:${item.id}`}>
                                <span>{text.typeLabels[item.type]}</span>
                                <a href={item.url}>{item.title}</a>
                            </li>
                        ))}
                    </ul>
                ) : status === 'ready' ? (
                    <StateCard icon="search" role="status" title={<h2>{text.noResultsTitle}</h2>}>
                        <p>{text.noResultsDescription}</p>
                    </StateCard>
                ) : null}
                {hasCriteria && status === 'loading' && <LoadingState label={text.loading} />}
            </div>
        </Page>
    );
}
