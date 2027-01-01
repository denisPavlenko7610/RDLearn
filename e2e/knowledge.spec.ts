import {expect, test} from '@playwright/test';

const articles = [
    {
        id: 'kb-csharp-hashset',
        slug: 'csharp-hashset',
        title: 'Множество HashSet<T> в C#',
        description: 'Коллекция уникальных значений.',
        tags: ['csharp', 'collections'],
        aliases: ['HashSet C#', 'уникальные значения C#'],
    },
    {
        id: 'kb-csharp-conditions',
        slug: 'csharp-conditions',
        title: 'Условия в C#',
        description: 'Выбор ветви программы.',
        tags: ['csharp', 'syntax'],
        aliases: ['ветвление C#'],
    },
];

const articleDetail = {
    schemaVersion: 1,
    id: 'kb-csharp-hashset',
    slug: 'csharp-hashset',
    locale: 'ru',
    revision: 1,
    status: 'published',
    title: 'Множество HashSet<T> в C#',
    description: 'Коллекция уникальных значений.',
    tags: ['csharp', 'collections'],
    aliases: ['HashSet C#', 'уникальные значения C#'],
    verifiedVersion: '.NET 11',
    sourceLinks: [
        {
            label: 'Документация Microsoft',
            url: 'https://learn.microsoft.com/dotnet/api/system.collections.generic.hashset-1',
        },
    ],
    relatedLessons: [
        {
            id: 'cs-lesson-012',
            title: 'Коллекции',
            href: '/learn/csharp-basic/collections',
            exercises: [{id: 'cs-ex-123', title: 'Практика коллекций', href: '/practice/cs-ex-123'}],
        },
    ],
    relatedArticles: [
        {
            id: 'kb-csharp-conditions',
            slug: 'csharp-conditions',
            title: 'Условия в C#',
            description: 'Выбор ветви программы.',
            href: '/knowledge/csharp-conditions',
        },
    ],
    markdown:
        '# Множество HashSet<T> в C#\n\n## Уникальные значения\n\nМножество хранит уникальные элементы.\n\n```csharp run\nConsole.WriteLine("ready");\n```',
};

test('knowledge catalog searches aliases, filters categories, and resets at 360px', async ({page}) => {
    await page.setViewportSize({width: 360, height: 800});
    await page.route('**/api/v1/articles', route =>
        route.fulfill({
            contentType: 'application/json',
            body: JSON.stringify({schemaVersion: 1, articles}),
        }),
    );

    await page.goto('/knowledge');
    await expect(page.getByRole('heading', {level: 1, name: 'Справочник'})).toBeVisible();
    await expect(page.getByRole('link', {name: 'Множество HashSet<T> в C#'})).toHaveAttribute(
        'href',
        '/knowledge/csharp-hashset',
    );
    await page.getByLabel('Категория').selectOption('collections');
    const search = page.getByRole('searchbox', {
        name: 'Название или поисковый запрос',
    });
    await search.fill('уникальные значения');
    await expect(page.locator('.knowledge-cards h2')).toHaveText(['Множество HashSet<T> в C#']);

    await search.fill('несуществующий запрос');
    await expect(page.getByRole('heading', {name: 'Ничего не найдено'})).toBeVisible();
    await page.getByRole('button', {name: 'Сбросить фильтры'}).click();
    await expect(page.locator('.knowledge-cards h2')).toHaveText(['Множество HashSet<T> в C#', 'Условия в C#']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('knowledge catalog explains when no articles are published', async ({page}) => {
    await page.route('**/api/v1/articles', route =>
        route.fulfill({
            contentType: 'application/json',
            body: JSON.stringify({schemaVersion: 1, articles: []}),
        }),
    );

    await page.goto('/knowledge');
    await expect(page.getByRole('heading', {name: 'Пока нет опубликованных статей'})).toBeVisible();
    await expect(page.getByText('Статьи появятся здесь после редакторской проверки.')).toBeVisible();
    await expect(page.getByRole('link', {name: 'Справочник', exact: true})).toHaveCount(0);
});

test('article page shows its outline, version, sources, learning links, bookmark, and runnable example', async ({
    page,
}) => {
    await page.route('**/api/v1/articles/csharp-hashset', route =>
        route.fulfill({contentType: 'application/json', body: JSON.stringify(articleDetail)}),
    );
    await page.route('**/api/v1/articles', route =>
        route.fulfill({contentType: 'application/json', body: JSON.stringify({schemaVersion: 1, articles})}),
    );

    await page.goto('/knowledge/csharp-hashset');
    await expect(page.getByRole('heading', {level: 1, name: 'Множество HashSet<T> в C#'})).toBeVisible();
    await expect(page.getByText('Проверено для .NET 11')).toBeVisible();
    await expect(
        page.getByRole('navigation', {name: 'Содержание статьи'}).getByRole('link', {name: 'Уникальные значения'}),
    ).toHaveAttribute('href', '#уникальные-значения');
    await expect(page.getByRole('link', {name: 'Практика коллекций'})).toHaveAttribute('href', '/practice/cs-ex-123');
    await expect(page.getByRole('link', {name: 'Документация Microsoft'})).toHaveAttribute('target', '_blank');

    await page.getByRole('button', {name: 'В закладки'}).click();
    await expect(page.getByRole('button', {name: 'Убрать из закладок'})).toBeVisible();
    await page.goto('/bookmarks');
    await expect(page.getByRole('link', {name: 'Множество HashSet<T> в C#'})).toHaveAttribute(
        'href',
        '/knowledge/csharp-hashset',
    );
    await page.goto('/knowledge/csharp-hashset');
    await page.getByRole('button', {name: 'Открыть в песочнице'}).click();
    await expect(page).toHaveURL(/\/playground\?lessonExample=/);
});

test('a removed article shows a not-found state with a return to the catalog', async ({page}) => {
    await page.route('**/api/v1/articles/removed-article', route =>
        route.fulfill({
            status: 404,
            contentType: 'application/problem+json',
            body: JSON.stringify({title: 'Not Found'}),
        }),
    );

    await page.goto('/knowledge/removed-article');
    await expect(page.getByRole('heading', {name: 'Статья недоступна'})).toBeVisible();
    await expect(page.getByRole('link', {name: 'Вернуться в справочник'})).toHaveAttribute('href', '/knowledge');
});
