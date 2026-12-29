import {expect, test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {runnerChannel, type RunnerReply, type RunnerRequest} from '../packages/runner-protocol/protocol';
import {replaceSource} from './monaco-helper';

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

    await replaceSource(page, 'while true do end');
    await page.clock.install();
    await check.click();
    await page.clock.fastForward(31_000);
    await expect(result).toHaveText('ТАЙМ-АУТ');
});

type Request = RunnerRequest extends infer Message
    ? Message extends RunnerRequest ? Omit<Message, 'channel'> : never
    : never;

test('Lua and Luau accept checks and recover after cancelling a loop', async ({page}) => {
    await page.goto('/');
    await page.evaluate(() => {
        const iframe = document.createElement('iframe');
        iframe.id = 'lua-test-runner';
        iframe.src = 'http://127.0.0.1:5174';
        document.body.append(iframe);
    });
    await page.frameLocator('#lua-test-runner').locator('body').waitFor({state: 'attached'});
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
    for (let n = 1; n <= 10; n += 1) {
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
