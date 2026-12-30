import assert from 'node:assert/strict';
import {test} from 'node:test';
import {testKit} from '../../../packages/test-kit/test-kit.ts';

/** Runs tests written with the kit and returns what it reports. */
function run(write) {
    return new Promise(resolve => {
        const results = [];
        const kit = (0, eval)(testKit)(result => (result ? results.push(result) : resolve(results)));
        write(kit);
    });
}
const statuses = results => results.map(({name, status}) => `${status} ${name}`);

test('failures name the value and the expectation, the others go on', async () => {
    const results = await run(({test, expect}) => {
        test('wrong', () => expect(3).toBe(4));
        test('right', () => expect({a: [1]}).toEqual({a: [1]}));
        test('not a spy', () => expect(() => {}).toHaveBeenCalled());
    });
    assert.deepEqual(statuses(results), ['failed wrong', 'passed right', 'failed not a spy']);
    assert.equal(results[0].message, 'AssertionError: expected 3 to be 4');
    assert.match(results[2].message, /is not a spy/);
});

test('hooks run around every test and an assertion that nobody waited for fails', async () => {
    const log = [];
    const results = await run(({describe, test, expect, beforeEach, afterEach}) => {
        beforeEach(() => log.push('outer'));
        describe('group', () => {
            beforeEach(() => log.push('inner'));
            afterEach(() => log.push('after'));
            test('waits', async () => {
                await expect(Promise.reject(new Error('no tea'))).rejects.toThrow('tea');
            });
            test('forgets', () => {
                expect(Promise.resolve(1)).resolves.toBe(1);
            });
        });
        test.each([[1, 2]])('%i before %i', (left, right) => expect(left).toBeLessThan(right));
    });
    assert.deepEqual(statuses(results), ['passed group > waits', 'failed group > forgets', 'passed 1 before 2']);
    assert.deepEqual(log, ['outer', 'inner', 'after', 'outer', 'inner', 'after', 'outer']);
});

test('fake timers and dates move only when they are told to, and come back', async () => {
    const {setTimeout: original, Date: OriginalDate} = globalThis;
    const results = await run(({test, expect, vi}) => {
        test('time', async () => {
            vi.useFakeTimers();
            vi.setSystemTime(new Date(2027, 0, 1));
            const ring = vi.fn();
            setInterval(ring, 100);
            vi.advanceTimersByTime(350);
            expect(ring).toHaveBeenCalledTimes(3);
            expect(new Date().getFullYear()).toBe(2027);
            vi.useRealTimers();
        });
        test('spies forget their calls before a test', () => {
            const load = vi.fn().mockReturnValueOnce('first').mockReturnValue('then');
            expect([load(), load(), load()]).toEqual(['first', 'then', 'then']);
        });
    });
    assert.deepEqual(statuses(results), ['passed time', 'passed spies forget their calls before a test']);
    assert.equal(globalThis.setTimeout, original);
    assert.equal(globalThis.Date, OriginalDate);
});
