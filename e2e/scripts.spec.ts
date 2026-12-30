import {readFileSync} from 'node:fs';
import {expect, test, type Page} from '@playwright/test';
import {replaceSource} from './editor-helper';

/** A sample exercise answers in place of a real one. */
async function openSample(page: Page, name: string) {
    const sample = JSON.parse(readFileSync(`tools/content/samples/${name}.json`, 'utf8'));
    await page.route('**/api/v1/exercises/cs-ex-002', async route => {
        const response = await route.fetch();
        const {solution: _, ...exercise} = sample;
        await route.fulfill({response, json: {...(await response.json()), ...exercise, id: 'cs-ex-002'}});
    });
    await page.goto('/practice/cs-ex-002');
    const output = page.locator('#practice-output');
    const result = output.locator('.result-state');
    const check = page.getByRole('button', {name: /Проверить/});
    return {
        sample,
        output,
        result,
        submit: async (source: string) => {
            await replaceSource(page, source);
            await check.click();
        },
    };
}

/** An endless program must stop on the button and on the time limit, and the next run must work. */
async function expectEndlessProgramStops(
    page: Page,
    {result, submit, sample}: Awaited<ReturnType<typeof openSample>>,
    endless: string,
) {
    await submit(endless);
    await expect(result).toHaveText('ВЫПОЛНЯЕТСЯ');
    await page.getByRole('button', {name: 'Остановить'}).click();
    await expect(result).toHaveText('ОСТАНОВЛЕНО');
    await submit(sample.solution);
    await expect(result).toHaveText('ПРОВЕРКА ПРОЙДЕНА');

    await page.clock.install();
    await submit(endless);
    await expect(result).toHaveText('ВЫПОЛНЯЕТСЯ');
    await page.clock.fastForward(31_000);
    await expect(result).toHaveText('ТАЙМ-АУТ');
}

test('JavaScript checks solutions, reports errors and stops an endless loop', async ({page}) => {
    const exercise = await openSample(page, 'js-ex-sample');
    const {sample, output, result, submit} = exercise;
    await submit(sample.solution.replace('await ', ''));
    await expect(result).toHaveText('ЕСТЬ РАСХОЖДЕНИЯ');
    await expect(output).toContainText('Promise { <pending> }');
    await submit(sample.starterCode + 'console.log(;');
    await expect(result).toHaveText('ОШИБКА КОМПИЛЯЦИИ');
    await expect(output.locator('.diagnostic')).toContainText('Строка 3');
    await submit(sample.starterCode + 'const depth = () => depth() + 1;\ndepth();');
    await expect(result).toHaveText('ОШИБКА ВЫПОЛНЕНИЯ');
    await expect(output).toContainText('слишком глубокая рекурсия');
    await submit(sample.solution);
    await expect(result).toHaveText('ПРОВЕРКА ПРОЙДЕНА');
    await expectEndlessProgramStops(page, exercise, sample.starterCode + 'while (true) {}');
});

test('SQL compares rows, reports errors and stops an endless query', async ({page}) => {
    const exercise = await openSample(page, 'sql-ex-sample');
    const {sample, output, result, submit} = exercise;
    await page.getByText('Таблицы этой задачи').click();
    await expect(page.locator('.task-copy')).toContainText('CREATE TABLE crew');
    await submit(sample.starterCode);
    await expect(result).toHaveText('ЕСТЬ РАСХОЖДЕНИЯ');
    await submit("SELECT name FROM crew WHERE name IN ('Мира', 'Иона');");
    await expect(result).toHaveText('ЕСТЬ РАСХОЖДЕНИЯ');
    await expect(output).toContainText("(4, 'Кай', 'ночь')");
    await submit('SELECT name\nFORM crew;');
    await expect(output.locator('.diagnostic')).toContainText('Строка 2');
    await submit(sample.solution.replace(';', '\nORDER BY id DESC;'));
    await expect(result).toHaveText('ПРОВЕРКА ПРОЙДЕНА');
    await expectEndlessProgramStops(
        page,
        exercise,
        'WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n) SELECT COUNT(*) FROM n;',
    );
});

test('SQL checks the state of the table after a change', async ({page}) => {
    const {sample, output, result, submit} = await openSample(page, 'sql-ex-update');
    await expect(page.locator('.task-copy')).toContainText(sample.tests[0].query);
    await submit("UPDATE crew SET shift = 'день';");
    await expect(result).toHaveText('ЕСТЬ РАСХОЖДЕНИЯ');
    await expect(output).toContainText('Мира | день');
    await submit(sample.solution);
    await expect(result).toHaveText('ПРОВЕРКА ПРОЙДЕНА');
});

test('PostgreSQL plans a query, explains an error and stops an endless one', async ({page}) => {
    await page.goto('/practice/pg-ex-019');
    const output = page.locator('#practice-output');
    const result = output.locator('.result-state');
    const submit = async (source: string) => {
        await replaceSource(page, source);
        await page.getByRole('button', {name: /Проверить/}).click();
    };
    const question = "SELECT * FROM sales WHERE email = 'Guest7@horizon.city';";
    const count = "SELECT count(*) FROM sales WHERE email = 'Guest7@horizon.city';";
    await submit(`EXPLAIN (COSTS OFF) ${question}\n${count}`);
    await expect(result).toHaveText('ЕСТЬ РАСХОЖДЕНИЯ', {timeout: 60_000});
    await expect(output).toContainText('Seq Scan on sales');
    await submit('SELECT id\nFROM sales\nWHERE emal = 1;');
    await expect(output.locator('.diagnostic')).toContainText('Строка 3');
    await submit(`CREATE INDEX sales_email ON sales (email);\nEXPLAIN (COSTS OFF) ${question}\n${count}`);
    await expect(result).toHaveText('ПРОВЕРКА ПРОЙДЕНА');
    await submit('SELECT count(*) FROM generate_series(1, 100000000000);');
    await expect(result).toHaveText('ВЫПОЛНЯЕТСЯ');
    await page.getByRole('button', {name: 'Остановить'}).click();
    await expect(result).toHaveText('ОСТАНОВЛЕНО');
});

test('TypeScript shows every type error before the run and checks the fixed program', async ({page}) => {
    await page.goto('/practice/ts-ex-002');
    const output = page.locator('#practice-output');
    const check = page.getByRole('button', {name: /Проверить/});
    await check.click();
    await expect(output.locator('.result-state')).toHaveText('ОШИБКА КОМПИЛЯЦИИ');
    await expect(output.locator('.diagnostic')).toHaveCount(2);
    await expect(output.locator('.diagnostic').first()).toContainText('TS7006');
    await replaceSource(
        page,
        "function badge(name: string, floor: number) {\n    return `${name}, этаж ${floor}`;\n}\n\nconsole.log(badge('Мира', 3));",
    );
    await check.click();
    await expect(output.locator('.result-state')).toHaveText('ПРОВЕРКА ПРОЙДЕНА');
});
