import {expect, test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {runnerChannel, type RunnerReply, type RunnerRequest} from '../packages/runner-protocol/protocol';
import {replaceSource} from './editor-helper';

test('opens a Lua lesson and checks an exercise through the editor', async ({page}) => {
    await page.goto('/learn/lua-basics/lua-lesson-003');
    await page.getByRole('button', {name: 'Показать урок целиком'}).click();
    await page.locator('.lesson-example').getByRole('button', {name: 'Запустить'}).click();
    await expect(page.locator('.lesson-example-output')).toHaveText(/string\s+number\s+boolean\s+nil/);
    await page.locator('a[href="/practice/lua-ex-005"]').first().click();
    const check = page.getByRole('button', {name: /Проверить/});
    const result = page.locator('#practice-output .result-state');
    await replaceSource(page, 'local reading = "12"\nprint("string")');
    await check.click();
    await expect(result).toHaveText('ЕСТЬ РАСХОЖДЕНИЯ');
    await replaceSource(page, 'local reading = "12"\nprint(type(reading))');
    await check.click();
    await expect(page.locator('#practice-output .task-explanation')).toBeVisible();

    await replaceSource(page, 'local reading = "12"\nwhile true do end');
    await page.clock.install();
    await check.click();
    await page.clock.fastForward(31_000);
    await expect(result).toHaveText('ТАЙМ-АУТ');
});

test('opens the Lua numbers module and checks rounding through the editor', async ({page}) => {
    await page.goto('/learn/lua-basics/lua-lesson-010');
    await page.getByRole('button', {name: 'Показать урок целиком'}).click();
    await page.locator('.lesson-example').getByRole('button', {name: 'Запустить'}).click();
    await expect(page.locator('.lesson-example-output')).toHaveText(/3\s+4/);
    await page.locator('a[href="/practice/lua-ex-020"]').click();
    const check = page.getByRole('button', {name: /Проверить/});
    await replaceSource(page, 'local reading = -2.5\nprint(-3)');
    await check.click();
    await expect(page.locator('#practice-output .result-state')).toHaveText('ЕСТЬ РАСХОЖДЕНИЯ');
    await replaceSource(page, 'local reading = -2.5\nprint(math.floor(reading))');
    await check.click();
    await expect(page.locator('#practice-output .task-explanation')).toBeVisible();
});

test('opens the Lua strings lesson and checks formatted output in the editor', async ({page}) => {
    await page.goto('/learn/lua-basics/lua-lesson-015');
    await page.getByRole('button', {name: 'Показать урок целиком'}).click();
    await page.locator('.lesson-example').getByRole('button', {name: 'Запустить'}).click();
    await expect(page.locator('.lesson-example-output')).toHaveText('Север · 4.5 °C');
    await page.locator('a[href="/practice/lua-ex-030"]').click();
    const check = page.getByRole('button', {name: /Проверить/});
    await replaceSource(page, 'local charge = 87.5\nprint("Заряд: 87.50%")');
    await check.click();
    await expect(page.locator('#practice-output .result-state')).toHaveText('ЕСТЬ РАСХОЖДЕНИЯ');
    await replaceSource(page, 'local charge = 87.5\nprint(string.format("Заряд: %.2f%%", charge))');
    await check.click();
    await expect(page.locator('#practice-output .task-explanation')).toBeVisible();
});

type Request = RunnerRequest extends infer Message
    ? Message extends RunnerRequest ? Omit<Message, 'channel'> : never
    : never;

test('Lua and Luau accept checks and recover after cancelling a loop', async ({page}) => {
    await page.goto('/');
    await page.evaluate(() => new Promise<void>(resolve => {
        const iframe = document.createElement('iframe');
        iframe.id = 'lua-test-runner';
        iframe.addEventListener('load', () => resolve(), {once: true});
        iframe.src = 'http://127.0.0.1:5174';
        document.body.append(iframe);
    }));
    const request = (message: Request, reply: RunnerReply['type']) =>
        page.evaluate(({message, reply, runnerChannel}) => new Promise<RunnerReply>((resolve, reject) => {
            const origin = 'http://127.0.0.1:5174';
            const frame = (document.getElementById('lua-test-runner') as HTMLIFrameElement).contentWindow!;
            const timer = window.setTimeout(() => {
                window.removeEventListener('message', onMessage);
                reject(new Error('Runner reply timed out: ' + reply));
            }, 20_000);

            function onMessage(event: MessageEvent<RunnerReply>) {
                if (event.source !== frame || event.origin !== origin) return;
                if (event.data.type !== reply && event.data.type !== 'startup-failure') return;
                window.clearTimeout(timer);
                window.removeEventListener('message', onMessage);
                resolve(event.data);
            }

            window.addEventListener('message', onMessage);
            frame.postMessage({...message, channel: runnerChannel}, origin);
        }), {message, reply, runnerChannel});

    expect(await request({type: 'hello', language: 'lua'}, 'ready')).toMatchObject({type: 'ready'});
    for (let n = 1; n <= 30; n += 1) {
        const lesson = String(Math.ceil(n / 2)).padStart(3, '0');
        const id = 'lua-ex-' + String(n).padStart(3, '0');
        const exercise = JSON.parse(readFileSync('content/courses/lua/basics/lua-lesson-' + lesson + '/' + id + '.json', 'utf8'));
        const tests = exercise.tests.map(({id: name, ...rest}) => ({name, ...rest}));
        expect(await request({
            type: 'check',
            id,
            source: exercise.solution,
            tests
        }, 'result'), id).toMatchObject({status: 'passed'});
        expect(await request({
            type: 'check',
            id,
            source: exercise.starterCode,
            tests
        }, 'result'), id).toMatchObject({status: 'failed-tests'});
    }
    for (const language of ['lua', 'luau'] as const) {
        expect(await request({type: 'hello', language}, 'ready')).toMatchObject({type: 'ready'});
        expect(await request({
            type: 'run',
            id: 'invalid',
            source: 'local ='
        }, 'result')).toMatchObject({status: 'compile-error'});
        await page.evaluate(runnerChannel => {
            const frame = (document.getElementById('lua-test-runner') as HTMLIFrameElement).contentWindow!;
            frame.postMessage({
                channel: runnerChannel,
                type: 'run',
                id: 'loop',
                source: 'while true do end'
            }, 'http://127.0.0.1:5174');
        }, runnerChannel);
        expect(await request({type: 'cancel', id: 'loop'}, 'cancelled')).toMatchObject({type: 'cancelled'});
        expect(await request({type: 'hello', language}, 'ready')).toMatchObject({type: 'ready'});
        const source = language === 'luau' ? 'local value: number = 2\nprint(value)' : 'print(2)';
        expect(await request({
            type: 'check',
            id: 'recovered',
            source,
            tests: [{name: 'output', expectedStdout: '2\n'}]
        }, 'result')).toMatchObject({status: 'passed'});
    }
});
