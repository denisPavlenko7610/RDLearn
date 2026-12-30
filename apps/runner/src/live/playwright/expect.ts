import {toAccessibleName} from '../accessible-name.ts';
import {readRole} from '../roles.ts';
import {pause, poll} from './clock.ts';
import {isVisible, Locator, normalize, quote, type TextMatcher} from './locator.ts';
import {matchesUrl, SeenResponse, type UrlMatcher} from './network.ts';
import {Page} from './page.ts';
import type {Robot} from './robot.ts';
import type {StepLog} from './steps.ts';

type Check = {holds: boolean; expected: string; received: string};
type Matchers = Record<string, (...args: unknown[]) => unknown> & {not: Matchers};
type Look = (elements: HTMLElement[], only: () => HTMLElement | undefined, ...args: never[]) => Check;
type Kit = {expect: ((value: unknown, note?: string) => object) & Record<string, unknown>};
interface ExpectHost {
    log: StepLog;
    robot: Robot;
    timeout: number;
    /** `expect.soft` keeps the test going and tells about the error at the end. */
    onSoftError: (error: unknown) => void;
    /** An assertion without `await` outlives its test, and the test has to notice that. */
    watch: <T>(work: Promise<T>, about: string) => Promise<T>;
    site: () => string;
}

const missing = '<element(s) not found>';
const show = (value: unknown): string =>
    Array.isArray(value)
        ? `[${value.map(show).join(', ')}]`
        : value instanceof RegExp
          ? String(value)
          : typeof value === 'string'
            ? `"${value}"`
            : String(value);
const equals = (text: string, wanted: TextMatcher) =>
    typeof wanted === 'string' ? text === normalize(wanted) : wanted.test(text);
const includes = (text: string, wanted: TextMatcher) =>
    typeof wanted === 'string' ? text.includes(normalize(wanted)) : wanted.test(text);

/** A matcher about one element: when it is not there, nothing holds, and `not` does not help. */
const about =
    (
        read: (element: HTMLElement, ...args: never[]) => string | boolean,
        holds?: (value: never, ...args: never[]) => boolean,
        name?: string,
    ): Look =>
    (_, only, ...args) => {
        const element = only();
        const value = element ? read(element, ...args) : undefined;
        const expected = name ?? show(args.at(-1));
        if (value === undefined) return {holds: false, expected, received: missing};
        const isRight = holds ? holds(value as never, ...args) : value === true;
        return {
            holds: isRight,
            expected,
            received: typeof value === 'string' ? show(value) : isRight ? expected : `not ${expected}`,
        };
    };
const isDisabled = (element: Element) =>
    element.matches(':disabled') || element.closest('[aria-disabled="true"]') !== null;

/** Texts of a list are compared one by one; `toContainText` lets the page have others between them. */
function compareTexts(elements: HTMLElement[], wanted: TextMatcher[], isPart: boolean): boolean {
    const texts = elements.map(element => normalize(element.textContent));
    if (!isPart) return texts.length === wanted.length && texts.every((text, index) => equals(text, wanted[index]));
    let next = 0;
    for (const text of texts) if (next < wanted.length && includes(text, wanted[next])) next++;
    return next === wanted.length;
}
const texts =
    (isPart: boolean): Look =>
    (elements, only, wanted: TextMatcher | TextMatcher[]) => {
        if (Array.isArray(wanted))
            return {
                holds: compareTexts(elements, wanted, isPart),
                expected: show(wanted),
                received: show(elements.map(element => normalize(element.textContent))),
            };
        const element = only();
        if (!element) return {holds: false, expected: show(wanted), received: missing};
        const text = normalize(element.textContent);
        return {holds: (isPart ? includes : equals)(text, wanted), expected: show(wanted), received: show(text)};
    };

const looks: Record<string, Look> = {
    toBeVisible: (_, only) => {
        const element = only();
        const holds = element !== undefined && isVisible(element);
        return {holds, expected: 'visible', received: element ? (holds ? 'visible' : 'hidden') : missing};
    },
    toBeHidden: (_, only) => {
        const element = only();
        const holds = element === undefined || !isVisible(element);
        return {holds, expected: 'hidden', received: holds ? 'hidden' : 'visible'};
    },
    toBeAttached: elements => ({
        holds: elements.length > 0,
        expected: 'attached',
        received: elements.length ? 'attached' : missing,
    }),
    toHaveCount: (elements, _, count: number) => ({
        holds: elements.length === count,
        expected: String(count),
        received: String(elements.length),
    }),
    toBeEnabled: about(element => !isDisabled(element), undefined, 'enabled'),
    toBeDisabled: about(isDisabled, undefined, 'disabled'),
    toBeEditable: about(element => !isDisabled(element) && !element.matches(':read-only'), undefined, 'editable'),
    toBeChecked: about(
        element => (element as HTMLInputElement).checked ?? element.getAttribute('aria-checked') === 'true',
        undefined,
        'checked',
    ),
    // A hidden frame gets no focus, so `focus-mark.ts` writes down who has asked for it.
    toBeFocused: about(
        element => element === document.activeElement || element.hasAttribute('data-focused'),
        undefined,
        'focused',
    ),
    toBeEmpty: about(
        element => (element instanceof HTMLInputElement ? !element.value : !normalize(element.textContent)),
        undefined,
        'empty',
    ),
    toBeInViewport: about(
        element => {
            const {top, bottom} = element.getBoundingClientRect();
            return bottom > 0 && top < innerHeight;
        },
        undefined,
        'in viewport',
    ),
    toHaveText: texts(false),
    toContainText: texts(true),
    toHaveValue: about(
        element => (element as HTMLInputElement).value,
        (value: string, wanted: TextMatcher) => (typeof wanted === 'string' ? value === wanted : wanted.test(value)),
    ),
    toHaveAccessibleName: about(toAccessibleName, equals as never),
    toHaveRole: about(element => readRole(element) ?? '', equals as never),
    toHaveId: about(element => element.id, equals as never),
    toHaveClass: about(element => element.className, equals as never),
    toContainClass: about(
        element => element.className,
        (value: string, wanted: string) => wanted.split(/\s+/).every(name => value.split(/\s+/).includes(name)),
    ),
    toHaveAttribute: about(
        (element, name: string) => element.getAttribute(name) ?? '',
        (value: string, _name: string, ...rest: TextMatcher[]) => (rest.length ? equals(value, rest[0]) : true),
    ),
    toHaveCSS: about(
        (element, name: string) => getComputedStyle(element).getPropertyValue(name),
        (value: string, _name: string, wanted: TextMatcher) => equals(value, wanted),
    ),
};
// Without a value an attribute only has to be there.
const readAttribute = looks.toHaveAttribute;
looks.toHaveAttribute = (elements, only, ...args) => {
    const [name, ...rest] = args as unknown as [string, ...TextMatcher[]];
    const element = only();
    if (rest.length || !element || element.hasAttribute(name)) return readAttribute(elements, only, ...args);
    return {holds: false, expected: `attribute ${quote(name)}`, received: 'no attribute'};
};
const absent = new Set(['toBeVisible', 'toBeHidden', 'toBeAttached', 'toHaveCount']);

interface Assertion {
    /** The text of the locator or `page`. */
    subject: string;
    name: string;
    args: unknown[];
    isNot: boolean;
    timeout: number;
    look: () => Check;
    /** What the robot shows. */
    point?: () => Element | undefined;
}

/** Runs the action until it stops failing. */
async function repeat(action: () => unknown, timeout: number): Promise<void> {
    const end = performance.now() + timeout;
    for (;;) {
        try {
            await action();
            return;
        } catch (error) {
            if (performance.now() >= end) throw error;
        }
        await pause(50);
    }
}

export function createExpect(host: ExpectHost, kit: Kit) {
    const defaultTimeout = host.timeout;

    /** Looks until the condition holds. */
    async function retry({subject, name, args, isNot, timeout, look, point}: Assertion) {
        const call = `.${isNot ? 'not.' : ''}${name}`;
        await host.log.run(`expect(${subject})${call}(${args.map(show).join(', ')})`, async () => {
            // Without `await` even the quickest assertion comes too late.
            await pause(0);
            let last: Check | undefined;
            const found = await poll(() => {
                last = look();
                const isMissing = last.received === missing && !absent.has(name);
                return last.holds !== isNot && !(isNot && isMissing) ? true : undefined;
            }, timeout);
            await host.robot.look(point?.(), found === true);
            if (found) return;
            const {expected, received} = last!;
            throw new Error(
                `${describeCall({subject, name, args, isNot})}Expected: ${isNot ? 'not ' : ''}${expected}\nReceived: ${received}\nTimeout: ${timeout}ms`,
            );
        });
    }
    /** The first lines of a failure, as Playwright writes them. */
    const describeCall = ({subject, name, args, isNot}: Pick<Assertion, 'subject' | 'name' | 'args' | 'isNot'>) => {
        const isPage = subject === 'page';
        const title = `expect(${isPage ? 'page' : 'locator'}).${isNot ? 'not.' : ''}${name}(${args.length ? 'expected' : ''}) failed\n\n`;
        return title + (isPage ? '' : `Locator: ${subject}\n`);
    };
    const start = (assertion: Assertion) => host.watch(retry(assertion), describeCall(assertion));

    const takeTimeout = (args: unknown[]): [unknown[], number] => {
        const last = args.at(-1);
        const hasOptions =
            typeof last === 'object' && last !== null && !(last instanceof RegExp) && !Array.isArray(last);
        const timeout = hasOptions ? (last as {timeout?: number}).timeout : undefined;
        return [hasOptions ? args.slice(0, -1) : args, timeout ?? defaultTimeout];
    };

    const aboutLocator = (locator: Locator, isNot: boolean) =>
        Object.fromEntries(
            Object.entries(looks).map(([name, look]) => [
                name,
                (...all: unknown[]) => {
                    const [args, timeout] = takeTimeout(all);
                    const point = () => {
                        const found = locator.elements();
                        return found.length === 1 ? found[0] : undefined;
                    };
                    return start({
                        subject: String(locator),
                        name,
                        args,
                        isNot,
                        timeout,
                        look: () => look(locator.elements(), () => locator.single(), ...(args as never[])),
                        point,
                    });
                },
            ]),
        );

    function aboutPage(page: Page, isNot: boolean) {
        const check =
            (name: string, read: () => string, holds: (value: string, wanted: never) => boolean) =>
            (wanted: UrlMatcher, {timeout = defaultTimeout} = {}) =>
                start({
                    subject: 'page',
                    name,
                    args: [wanted],
                    isNot,
                    timeout,
                    look: () => {
                        const value = read();
                        return {holds: holds(value, wanted as never), expected: show(wanted), received: show(value)};
                    },
                });
        return {
            toHaveTitle: check('toHaveTitle', () => document.title, equals as never),
            toHaveURL: check(
                'toHaveURL',
                () => page.url(),
                (value, wanted: UrlMatcher) => matchesUrl(value, wanted, host.site()),
            ),
        };
    }

    const aboutResponse = (response: SeenResponse, isNot: boolean) => ({
        async toBeOK() {
            if (response.ok() !== isNot) return;
            throw new Error(
                `expect(response).${isNot ? 'not.' : ''}toBeOK() failed\n\nExpected: ${isNot ? 'not ' : ''}200..299\nReceived: ${response.status()}\n${await response.text()}`,
            );
        },
    });

    /** Asks again until the usual matcher agrees. */
    const again = (read: () => unknown, {timeout = defaultTimeout}: {timeout?: number} = {}) => {
        const run = (name: string, args: unknown[], isNot: boolean) => {
            const title = `expect.poll(...).${isNot ? 'not.' : ''}${name}(${args.map(show).join(', ')})`;
            const work = host.log.run(title, () =>
                repeat(async () => {
                    const api = kit.expect(await read()) as Matchers;
                    (isNot ? api.not : api)[name](...args);
                }, timeout),
            );
            return host.watch(work, `${title} failed\n`);
        };
        const wrap = (isNot: boolean): object =>
            new Proxy(
                {},
                {
                    get: (_, name: string) =>
                        name === 'not' ? wrap(true) : (...args: unknown[]) => run(name, args, isNot),
                },
            );
        return wrap(false);
    };

    function expect(value: unknown): object {
        if (value instanceof Locator) return {...aboutLocator(value, false), not: aboutLocator(value, true)};
        if (value instanceof Page) return {...aboutPage(value, false), not: aboutPage(value, true)};
        if (value instanceof SeenResponse) return {...aboutResponse(value, false), not: aboutResponse(value, true)};
        const api = kit.expect(value);
        if (typeof value !== 'function') return api;
        const toPass = ({timeout = defaultTimeout} = {}) =>
            host.watch(repeat(value as () => unknown, timeout), 'expect(callback).toPass() failed\n');
        return Object.assign(api, {toPass});
    }

    const soft = (value: unknown): object => {
        const wrap = (api: object): object =>
            new Proxy(api, {
                get(target, name) {
                    const part = Reflect.get(target, name) as unknown;
                    if (name === 'not') return wrap(part as object);
                    if (typeof part !== 'function') return part;
                    return (...args: unknown[]) => {
                        try {
                            const result = (part as (...args: unknown[]) => unknown)(...args);
                            return result instanceof Promise ? result.catch(host.onSoftError) : result;
                        } catch (error) {
                            host.onSoftError(error);
                        }
                    };
                },
            });
        return wrap(expect(value));
    };
    const {any, anything, objectContaining, stringContaining, arrayContaining} = kit.expect;
    return Object.assign(expect, {
        any,
        anything,
        objectContaining,
        stringContaining,
        arrayContaining,
        poll: again,
        soft,
    });
}
