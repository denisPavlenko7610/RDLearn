import {readFileSync} from 'node:fs';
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

test('site search fetches the index on first query and keeps query matching in the browser', async ({page}) => {
    let indexRequests = 0;
    let requestedIndexUrl = '';
    await page.route('**/content/search-index.json', async route => {
        indexRequests++;
        requestedIndexUrl = route.request().url();
        await route.fulfill({
            json: {
                schemaVersion: 1,
                items: [
                    {
                        type: 'lesson',
                        id: 'cs-lesson-010',
                        title: 'Массивы',
                        text: 'Работа с массивами',
                        language: 'csharp',
                        url: '/learn/csharp-basic/arrays',
                    },
                    {
                        type: 'lesson',
                        id: 'py-lesson-011',
                        title: 'HashSet и множества Python',
                        text: 'Коллекция уникальных значений.',
                        language: 'python',
                        url: '/learn/python-basics/sets',
                    },
                    {
                        type: 'article',
                        id: 'kb-csharp-hashset',
                        title: 'Множество HashSet<T> в C#',
                        text: 'Коллекция уникальных значений.',
                        aliases: ['HashSet C#'],
                        language: 'csharp',
                        version: '.NET 11',
                        url: '/knowledge/csharp-hashset',
                    },
                ],
            },
        });
    });

    await page.goto('/search');
    await expect(page.getByRole('heading', {level: 1, name: 'Поиск по сайту'})).toBeVisible();
    await expect(page.getByRole('heading', {name: 'Введи тему или название'})).toBeVisible();
    expect(indexRequests).toBe(0);

    const search = page.getByRole('searchbox', {name: 'Что ищем?'});
    await search.fill('HashSet');
    await expect(page).toHaveURL(/\/search\?q=HashSet$/);
    await expect(page.getByRole('link', {name: 'Множество HashSet<T> в C#'})).toHaveAttribute(
        'href',
        '/knowledge/csharp-hashset',
    );
    expect(indexRequests).toBe(1);
    expect(new URL(requestedIndexUrl).pathname).toBe('/content/search-index.json');
    expect(new URL(requestedIndexUrl).search).toBe('');

    await page.getByLabel('Тип материала').selectOption('article');
    await page.getByLabel('Язык программирования').selectOption('python');
    await expect(page.getByRole('heading', {name: 'Материалы не найдены'})).toBeVisible();
    await page.getByLabel('Язык программирования').selectOption('csharp');
    await page.getByLabel('Версия').selectOption('.NET 11');
    await expect(page.getByRole('link', {name: 'Множество HashSet<T> в C#'})).toBeVisible();

    await search.fill('неизвестное слово');
    await expect(page.getByRole('heading', {name: 'Материалы не найдены'})).toBeVisible();
    expect(indexRequests).toBe(1);
});

test('site search shows titles before bodies and retries a missing part without reloading the catalog', async ({page}) => {
    const part = '1234567890abcdefabcd';
    let catalogs = 0;
    let bodies = 0;
    await page.route('**/content/search-index.json', route => {
        catalogs++;
        return route.fulfill({
            json: {
                schemaVersion: 2,
                items: [
                    {type: 'lesson', id: 'a', title: 'Поиск', url: '/learn/a', part},
                    {type: 'lesson', id: 'b', title: 'Словарь', url: '/learn/b', part},
                ],
            }
        });
    });
    let release!: () => void;
    const waiting = new Promise<void>(resolve => {
        release = resolve;
    });
    await page.route('**/content/search/**', async route => {
        expect(route.request().url()).toBe(new URL('/content/search/' + part + '.json', page.url()).href);
        bodies++;
        if (bodies === 1) {
            await waiting;
            return route.fulfill({status: 503});
        }
        return route.fulfill({json: {'lesson:a': 'Заголовок', 'lesson:b': 'Поиск по ключу'}});
    });
    await page.goto('/search?q=поиск');
    await expect(page.locator('.site-search-list a')).toHaveText(['Поиск']);
    await expect.poll(() => bodies).toBe(1);
    release();
    await page.getByRole('button', {name: 'Повторить поиск'}).click();
    await expect(page.locator('.site-search-list a')).toHaveText(['Поиск', 'Словарь']);
    await page.getByRole('searchbox', {name: 'Что ищем?'}).fill('ключу');
    await expect(page.locator('.site-search-list a')).toHaveText(['Словарь']);
    expect(catalogs).toBe(1);
    expect(bodies).toBe(2);
});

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

test('article comparisons switch code and notes locally without changing the saved language', async ({page}) => {
    await page.setViewportSize({width: 360, height: 800});
    const slug = 'csharp-console-output';
    const manifest = JSON.parse(readFileSync(`content/articles/${slug}/article.json`, 'utf8'));
    const markdown = readFileSync(`content/articles/${slug}/article.md`, 'utf8');
    await page.route(`**/api/v1/articles/${slug}`, route =>
        route.fulfill({json: {...articleDetail, ...manifest, markdown}}),
    );
    await page.route('**/api/v1/articles/csharp-hashset', route => route.fulfill({json: articleDetail}));

    await page.goto('/settings');
    await page.locator('.language-picker input[value="none"]').check();
    await page.goto('/knowledge/' + slug);
    await expect(page.getByRole('heading', {name: manifest.title, exact: true})).toBeVisible();
    await expect(page.locator('.lesson-compare, .lesson-compare-offer')).toHaveCount(0);
    await page.goto('/settings');
    const python = page.locator('.language-picker input[value="python"]');
    await python.check();
    await expect(python).toBeChecked();
    await page.goto('/knowledge/' + slug);
    const block = page.locator('.lesson-compare');
    const picker = block.getByRole('combobox', {name: 'С чем сравнить'});
    await expect(picker).toHaveValue('python');
    await expect(block.locator('pre')).toHaveText(['print("Ready")', 'Console.WriteLine("Ready");']);
    await expect(block.locator('.lesson-compare-note')).toContainText('end=""');
    await picker.selectOption('javascript');
    await expect(block.locator('pre')).toHaveText(['console.log("Ready");', 'Console.WriteLine("Ready");']);
    await expect(block.locator('.lesson-compare-note')).toContainText('с заглавной буквы');
    await expect(block.locator('.lesson-compare-note')).not.toContainText('end=""');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await page.reload();
    await expect(picker).toHaveValue('python');

    await page.goto('/knowledge/csharp-hashset');
    await expect(page.getByRole('heading', {name: 'Уникальные значения'})).toBeVisible();
    await expect(page.locator('.lesson-compare, .lesson-compare-offer')).toHaveCount(0);
});