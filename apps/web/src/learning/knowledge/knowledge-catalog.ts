export interface ArticleSummary {
    id: string;
    slug: string;
    title: string;
    description: string;
    tags: string[];
    aliases: string[];
}

export interface ArticleCategory {
    id: string;
    label: string;
}

export interface ArticleCatalog {
    schemaVersion: 1;
    articles: ArticleSummary[];
}

export interface ArticleDetail extends ArticleSummary {
    schemaVersion: 1;
    locale: string;
    revision: number;
    status: 'draft' | 'review' | 'published';
    verifiedVersion: string;
    sourceLinks: {label: string; url: string}[];
    relatedLessons: {
        id: string;
        title: string;
        href: string;
        exercises?: {id: string; title: string; href: string}[];
    }[];
    relatedArticles: {id: string; slug: string; title: string; description: string; href: string}[];
    markdown: string;
}

const categoryLabels: Record<string, string> = {
    arrays: 'Массивы',
    async: 'Асинхронность',
    await: 'Асинхронность',
    branching: 'Ветвление',
    classes: 'Классы',
    collections: 'Коллекции',
    comparison: 'Сравнения',
    conditions: 'Условия',
    csharp: 'C#',
    generics: 'Обобщения',
    oop: 'Объектно-ориентированное программирование',
    operators: 'Операторы',
    objects: 'Объекты',
    syntax: 'Синтаксис',
    tasks: 'Задачи',
    unity: 'Unity',
};

function categoryLabel(id: string): string {
    return categoryLabels[id] ?? id.replaceAll('-', ' ');
}

function normalize(value: string): string {
    return value.trim().toLocaleLowerCase('ru');
}

export function articleCategories(articles: readonly ArticleSummary[]): ArticleCategory[] {
    return [...new Set(articles.flatMap(({tags}) => tags))].sort().map(id => ({id, label: categoryLabel(id)}));
}

export function articleCategoryLabel(id: string): string {
    return categoryLabel(id);
}

export function filterArticleSummaries(
    articles: readonly ArticleSummary[],
    category: string,
    query: string,
): ArticleSummary[] {
    const search = normalize(query);
    return articles.filter(article => {
        if (category && !article.tags.includes(category)) return false;
        return !search || normalize(`${article.title}\n${article.aliases.join('\n')}`).includes(search);
    });
}
