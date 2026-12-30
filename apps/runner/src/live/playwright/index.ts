import type {NetworkEntry} from '../../../../../packages/live-page/protocol.ts';
import {testKit} from '../../../../../packages/test-kit/test-kit.ts';
import {splitFiles} from '../files.ts';
import {findPlace, runFiles, toScript} from '../modules.ts';
import {isServerFile} from '../server-file.ts';
import {createTestPanel, type TestResult} from '../test-panel.ts';
import {pause} from './clock.ts';
import {createExpect} from './expect.ts';
import {createFixtures, type FixtureDefinition, type Fixtures} from './fixtures.ts';
import {createRequest, Network} from './network.ts';
import {Page} from './page.ts';
import {Robot} from './robot.ts';
import {defaultAddress, findSite, PageSlot} from './site.ts';
import {StepLog} from './steps.ts';

/** Real Playwright waits 5 and 30 seconds. A lesson would be too slow, and its pages answer at once. */
const expectTimeout = 2_000;
const actionTimeout = 2_500;
const testTimeout = 15_000;

type Body = (fixtures: Fixtures, info: object) => unknown;
type KitTest = ((name: string, body: () => unknown) => void) &
    Record<'only' | 'skip', (name: string, body: () => unknown) => void>;
type Hook = (action: () => unknown) => void;
interface Kit {
    test: KitTest;
    describe: (name: string, body: () => void) => void;
    expect: never;
    vi: {
        useFakeTimers(): unknown;
        useRealTimers(): unknown;
        setSystemTime(value: unknown): unknown;
        advanceTimersByTimeAsync(ms: number): Promise<unknown>;
    };
    beforeEach: Hook;
    afterEach: Hook;
    beforeAll: Hook;
    afterAll: Hook;
}
interface StorageState {
    origins?: {origin?: string; localStorage: {name: string; value: string}[]}[];
}
interface Options {
    baseURL?: string;
    storageState?: StorageState;
    extraHTTPHeaders?: Record<string, string>;
}
interface Surroundings {
    /** The learner watches; a check only needs the results. */
    isShown: boolean;
    report: (entry: NetworkEntry) => void;
    onPageError: (listener: (error: unknown) => void) => void;
}

class Skip extends Error {
    name = 'Skip';
}

const style = `
#tests details { margin-left: 1.25rem; font-size: .85em; }
#tests summary { cursor: pointer; }
#tests ol { margin: .25rem 0; padding: 0; list-style: none; font-family: monospace; overflow-wrap: anywhere; }
#tests [data-step='failed'] { color: #c02637; font-weight: 700; }
#tests code { display: block; min-height: 1.4em; color: #a3216a; overflow-wrap: anywhere; }
`;

/**
 * Runs `*.spec.ts` of a lesson with the part of Playwright that the lessons use. There is no other browser: the tests
 * press the buttons of the page in this very frame. Resolves when the last test is over.
 */
export async function runPlaywright(text: string, {isShown, report, onPageError}: Surroundings): Promise<void> {
    const files = splitFiles(text, 'shop.spec.ts');
    const [spec] = files;
    const code = files.filter(file => file.name !== 'page.html' && !isServerFile(file));
    const slot = new PageSlot();
    const robot = new Robot(isShown);
    const log = new StepLog();
    const sheet = document.createElement('style');
    sheet.textContent = style;
    const panel = createTestPanel(document.documentElement);
    document.head.append(sheet);
    if (isShown) {
        const now = document.createElement('code');
        panel.element.querySelector('h2')!.after(now);
        log.onStep = step => (now.textContent = step);
        await waitUntilSeen(panel.element);
    }

    let allOver = () => {};
    const over = new Promise<void>(resolve => (allOver = resolve));
    let title = '';
    let softErrors: unknown[] = [];
    let failure: Error | undefined;
    /** Assertions that go on while nobody waits for them. */
    const forgotten = new Map<object, string>();
    const networks = new Map<string, Network>();
    let page: Page | undefined;
    onPageError(error => page?.tellError(error));

    const showSteps = (item: HTMLLIElement) => {
        if (!log.steps.length) return;
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = `Шаги: ${log.steps.length}`;
        const list = document.createElement('ol');
        for (const {title: name, depth, failed} of log.steps) {
            const line = document.createElement('li');
            line.textContent = name;
            line.style.marginLeft = `${depth}rem`;
            if (failed) line.dataset.step = 'failed';
            list.append(line);
        }
        details.open = log.steps.some(step => step.failed);
        details.append(summary, list);
        item.append(details);
    };
    /** `> 12 | await page.goto('/')`: the line that has failed. */
    const showPlace = () => {
        const origin = log.steps.findLast(step => step.failed)?.origin ?? failure;
        const found = origin && findPlace(origin, code);
        const text = found?.file.source.split('\n')[found.line - 1];
        return text?.trim() ? `\n\n> ${found!.line} | ${text.trim()}` : '';
    };
    const kit = (new Function(`return ${testKit}`)() as (report: (result: TestResult | null) => void) => Kit)(
        result => {
            if (!result) {
                panel.finish();
                log.onStep('');
                robot.rest();
                allOver();
                return;
            }
            const reason = /^Skip: (.*)$/s.exec(result.message ?? '')?.[1];
            const place = result.status === 'failed' ? showPlace() : '';
            const message =
                reason === undefined
                    ? result.message && result.message.replace(/^Error: /, '') + place
                    : reason || undefined;
            showSteps(panel.add({...result, status: reason === undefined ? result.status : 'skipped', message}));
            log.clear();
        },
    );

    /** Fixtures that come with Playwright. They are made when a test asks for them. */
    const createBuiltIn = (options: () => Options) => {
        const findNetwork = async () => {
            const site = options().baseURL ?? defaultAddress;
            const known = networks.get(site);
            if (known) return known;
            const network = new Network((await findSite(site, files)).server, site, report);
            networks.set(site, network);
            return network;
        };
        return {
            baseURL: async () => options().baseURL,
            browserName: async () => 'chromium',
            request: async () => createRequest(await findNetwork(), options().extraHTTPHeaders),
            page: async () => {
                const network = await findNetwork();
                const site = await findSite(network.site, files);
                for (const {localStorage: items} of options().storageState?.origins ?? [])
                    for (const {name, value} of items) localStorage.setItem(name, value);
                page = new Page({
                    site,
                    slot,
                    network,
                    log,
                    robot,
                    actionTimeout,
                    timeout: testTimeout / 3,
                    clock: kit.vi,
                });
                return page;
            },
            context: async () => ({
                storageState: async (): Promise<StorageState> => ({
                    origins: [
                        {
                            origin: options().baseURL ?? defaultAddress,
                            localStorage: Array.from({length: localStorage.length}, (_, index) =>
                                localStorage.key(index)!,
                            ).map(name => ({
                                name,
                                value: localStorage.getItem(name)!,
                            })),
                        },
                    ],
                }),
                clearCookies: async () => {},
                route: async (...args: Parameters<Network['route']>) => (await findNetwork()).route(...args),
            }),
        };
    };

    let options: Options = {};
    const fixtures = createFixtures(createBuiltIn(() => options));
    const info = () => ({title, retry: 0, attach: async () => {}, annotations: []});

    kit.beforeEach(() => {
        log.clear();
        softErrors = [];
        failure = undefined;
        forgotten.clear();
        page = undefined;
        options = {};
        localStorage.clear();
        sessionStorage.clear();
        networks.forEach(network => network.reset());
        slot.clear();
        window.scrollTo(0, 0);
    });
    kit.afterEach(async () => {
        await fixtures.tearDown();
        kit.vi.useRealTimers();
        const [late] = forgotten.values();
        if (late)
            throw new Error(`${late}Error: Test ended.\n\nПеред expect нет await: тест закончился раньше проверки.`);
        if (softErrors.length)
            throw new Error(
                softErrors.map(error => (error instanceof Error ? error.message : String(error))).join('\n\n'),
            );
        if (isShown) await pause(300);
    });

    const expect = createExpect(
        {
            log,
            robot,
            timeout: expectTimeout,
            onSoftError: error => softErrors.push(error),
            site: () => options.baseURL ?? defaultAddress,
            watch: (work, about) => {
                const key = {};
                forgotten.set(key, about);
                const done = () => forgotten.delete(key);
                work.then(done, done);
                return work;
            },
        },
        kit,
    );

    const createTest = (layers: Record<string, FixtureDefinition>[]) => {
        const bind = (body: Body, name?: string) => async () => {
            if (name !== undefined) {
                title = name;
                await fixtures.setUpAutomatic(layers);
            }
            let isLate = false;
            await Promise.race([
                fixtures.call(body, layers, info()).catch((error: unknown) => {
                    if (error instanceof Error) failure ??= error;
                    throw error;
                }),
                pause(testTimeout).then(() => {
                    isLate = true;
                }),
            ]);
            if (isLate) throw new Error(`Test timeout of ${testTimeout}ms exceeded.`);
        };
        const read = (args: unknown[]) => args.findLast(value => typeof value === 'function') as Body;
        const add =
            (to: (name: string, body: () => unknown) => void) =>
            (name: string, ...rest: unknown[]) =>
                to(name, bind(read(rest), name));
        /** `test.skip('name', body)` announces a test, `test.skip(condition, reason)` stops the current one. */
        const skip = (first?: unknown, ...rest: unknown[]) => {
            if (typeof first === 'string' && rest.length) return kit.test.skip(first, () => {});
            if (first === undefined || first) throw new Skip(typeof rest[0] === 'string' ? rest[0] : '');
        };
        const hook =
            (kind: Hook) =>
            (...args: unknown[]) =>
                kind(bind(read(args)));
        const describe = (...args: unknown[]) =>
            kit.describe(typeof args[0] === 'string' ? args[0] : '', read(args) as () => void);
        const test = add(kit.test);
        return Object.assign(test, {
            only: add(kit.test.only),
            skip,
            fixme: skip,
            describe: Object.assign(describe, {configure: () => {}, serial: describe, parallel: describe}),
            beforeEach: hook(kit.beforeEach),
            afterEach: hook(kit.afterEach),
            beforeAll: hook(kit.beforeAll),
            afterAll: hook(kit.afterAll),
            step: (name: string, action: () => unknown) => log.run(name, action),
            use: (next: Options) => kit.beforeEach(() => void (options = {...options, ...next})),
            extend: (more: Record<string, FixtureDefinition>) => createTest([...layers, more]),
            info,
            slow: () => {},
            setTimeout: () => {},
            expect,
        });
    };
    runFiles([spec, ...code.filter(file => file !== spec)], file => toScript(file), {
        '@playwright/test': {test: createTest([]), expect, devices: {}, __esModule: true},
    });
    await over;
}

/** Nobody should miss the show, so it starts when the frame comes into view. */
function waitUntilSeen(element: Element): Promise<void> {
    return new Promise(resolve => {
        const observer = new IntersectionObserver(
            entries => {
                if (!entries.some(entry => entry.isIntersecting)) return;
                observer.disconnect();
                resolve();
            },
            {threshold: 0.6},
        );
        observer.observe(element);
    });
}
