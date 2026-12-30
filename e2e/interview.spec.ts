import {expect, test} from '@playwright/test';

test('an interview question opens a strong answer and counts what was said', async ({page}) => {
    await page.goto('/learn/ai-engineer-interview/who-asks-what#три-профессии-под-одним-названием');
    const showWhole = page.getByRole('button', {name: 'Показать урок целиком'});
    if (await showWhole.count()) await showWhole.first().click();

    const ask = page.locator('.lesson-ask').first();
    await expect(ask.getByText('Сильный ответ')).toHaveCount(0);
    await ask.getByRole('textbox').fill('Готовые модели и продукт вокруг них');
    await ask.getByRole('button', {name: 'Сравнить с сильным ответом'}).click();

    await expect(ask.getByText('Сильный ответ')).toBeVisible();
    await ask.getByRole('checkbox').first().check();
    await expect(ask.getByText(/^Прозвучало 1 из \d+\.$/)).toBeVisible();
    for (const point of await ask.getByRole('checkbox').all()) await point.check();
    await expect(ask.getByText('Всё на месте.')).toBeVisible();
});
