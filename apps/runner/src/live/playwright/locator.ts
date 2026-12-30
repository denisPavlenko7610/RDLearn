import {toAccessibleName} from '../accessible-name.ts';
import {isReachable, readRole} from '../roles.ts';
import {pause, poll} from './clock.ts';
import {pressKey, setChecked, setText, typeText} from './input.ts';
import type {Robot} from './robot.ts';
import type {StepLog} from './steps.ts';

export type TextMatcher = string | RegExp;
type TextOptions = {exact?: boolean};
type RoleOptions = TextOptions & {
    name?: TextMatcher;
    level?: number;
    checked?: boolean;
    disabled?: boolean;
    pressed?: boolean;
    expanded?: boolean;
    selected?: boolean;
    includeHidden?: boolean;
};
type FilterOptions = {
    hasText?: TextMatcher;
    hasNotText?: TextMatcher;
    has?: Locator;
    hasNot?: Locator;
    visible?: boolean;
};
type ActionOptions = {timeout?: number; force?: boolean; modifiers?: string[]};

/** What a locator needs from the page it belongs to. */
export interface LocatorHost {
    robot: Robot;
    log: StepLog;
    actionTimeout: number;
}

interface Step {
    text: string;
    find: (elements: Element[]) => Element[];
}

export const normalize = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
export const quote = (text: TextMatcher) => (typeof text === 'string' ? `'${text}'` : String(text));

/** A string is looked for inside the text and in any case, unless it must be exact. */
export function fits(text: string, wanted: TextMatcher, exact = false): boolean {
    if (typeof wanted !== 'string') return wanted.test(text);
    return exact ? text === normalize(wanted) : text.toLowerCase().includes(normalize(wanted).toLowerCase());
}

export function isVisible(element: Element): boolean {
    const {width, height} = element.getBoundingClientRect();
    return width > 0 && height > 0 && getComputedStyle(element).visibility !== 'hidden';
}

const isDisabled = (element: Element) =>
    element.matches(':disabled') || element.closest('[aria-disabled="true"]') !== null;

const readText = (element: Element) =>
    normalize(
        element instanceof HTMLInputElement && ['button', 'submit', 'reset'].includes(element.type)
            ? element.value
            : element.textContent,
    );

const maxPreview = 90;
/** `<button class="buy">Купить</button>`: how Playwright shows an element in a message. */
export function preview(element: Element): string {
    const tag = element.tagName.toLowerCase();
    const attributes = [...element.attributes]
        .map(({name, value}) => (value ? ` ${name}="${value}"` : ` ${name}`))
        .join('');
    const text = element.childElementCount ? '…' : normalize(element.textContent);
    const whole = `<${tag}${attributes}>${text}${element.matches('input, img, br, hr') ? '' : `</${tag}>`}`;
    return whole.length > maxPreview ? `${whole.slice(0, maxPreview)}…` : whole;
}

function describeOptions(options: object): string {
    const parts = Object.entries(options)
        .filter(([, value]) => value !== undefined)
        .map(
            ([key, value]) =>
                `${key}: ${typeof value === 'string' || value instanceof RegExp ? quote(value) : String(value)}`,
        );
    return parts.length ? `{ ${parts.join(', ')} }` : '';
}
const call = (name: string, ...args: string[]) => `${name}(${args.filter(Boolean).join(', ')})`;

const inside = (elements: Element[], test: (element: Element) => boolean) =>
    elements.flatMap(element => [...element.querySelectorAll('*')].filter(test));
const inOrder = (elements: Element[]) =>
    [...new Set(elements)].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));

const isState = (element: Element, name: string, wanted: boolean | undefined) =>
    wanted === undefined || (element.getAttribute(name) === 'true') === wanted;

/** Finds elements again before every act, so a page that was drawn anew does not spoil the test. */
export class Locator {
    readonly #host: LocatorHost;
    readonly #steps: readonly Step[];

    constructor(host: LocatorHost, steps: readonly Step[] = []) {
        this.#host = host;
        this.#steps = steps;
    }

    toString() {
        return this.#steps.map(step => step.text).join('.');
    }

    /** Everything that fits right now. */
    elements(): HTMLElement[] {
        return this.#steps.reduce<Element[]>(
            (found, step) => inOrder(step.find(found)),
            [document.body],
        ) as HTMLElement[];
    }

    /** The only element; several ones are an error, because the test would act on a random one. */
    single(act = ''): HTMLElement | undefined {
        const found = this.elements();
        if (found.length > 1) {
            const list = found.slice(0, 5).map((element, index) => `    ${index + 1}) ${preview(element)}`);
            if (found.length > 5) list.push('    ...');
            throw new Error(
                `${act && `locator.${act}: Error: `}strict mode violation: ${this} resolved to ${found.length} elements:\n${list.join('\n')}`,
            );
        }
        return found[0];
    }

    #with(text: string, find: Step['find']) {
        return new Locator(this.#host, [...this.#steps, {text, find}]);
    }

    getByRole(role: string, options: RoleOptions = {}) {
        const {name, exact, level, checked, disabled, pressed, expanded, selected, includeHidden} = options;
        return this.#with(call('getByRole', quote(role), describeOptions(options)), elements =>
            inside(
                elements,
                element =>
                    readRole(element) === role &&
                    (includeHidden || isReachable(element)) &&
                    (level === undefined ||
                        element.tagName === `H${level}` ||
                        element.getAttribute('aria-level') === String(level)) &&
                    (checked === undefined ||
                        ((element as HTMLInputElement).checked ?? element.getAttribute('aria-checked') === 'true') ===
                            checked) &&
                    (disabled === undefined || isDisabled(element) === disabled) &&
                    isState(element, 'aria-pressed', pressed) &&
                    isState(element, 'aria-expanded', expanded) &&
                    isState(element, 'aria-selected', selected) &&
                    (name === undefined || fits(toAccessibleName(element), name, exact)),
            ),
        );
    }

    /** The smallest element that holds the text. */
    getByText(text: TextMatcher, options: TextOptions = {}) {
        const holds = (element: Element) =>
            !element.matches('script, style') && fits(readText(element), text, options.exact);
        return this.#with(call('getByText', quote(text), describeOptions(options)), elements =>
            inside(elements, element => holds(element) && ![...element.children].some(holds)),
        );
    }

    getByLabel(text: TextMatcher, options: TextOptions = {}) {
        return this.#with(call('getByLabel', quote(text), describeOptions(options)), elements =>
            inside(elements, element => {
                const labels = element.matches('input, select, textarea, button, meter, progress, output')
                    ? [...((element as HTMLInputElement).labels ?? [])].map(label => normalize(label.textContent))
                    : [];
                const named = (element.getAttribute('aria-labelledby') ?? '')
                    .split(/\s+/)
                    .map(id => normalize(id && document.getElementById(id)?.textContent));
                return [...labels, ...named, normalize(element.getAttribute('aria-label'))].some(
                    label => label && fits(label, text, options.exact),
                );
            }),
        );
    }

    #byAttribute(method: string, attribute: string, text: TextMatcher, options: TextOptions = {}) {
        return this.#with(call(method, quote(text), describeOptions(options)), elements =>
            inside(
                elements,
                element =>
                    element.hasAttribute(attribute) && fits(element.getAttribute(attribute)!, text, options.exact),
            ),
        );
    }

    getByPlaceholder(text: TextMatcher, options?: TextOptions) {
        return this.#byAttribute('getByPlaceholder', 'placeholder', text, options);
    }
    getByAltText(text: TextMatcher, options?: TextOptions) {
        return this.#byAttribute('getByAltText', 'alt', text, options);
    }
    getByTitle(text: TextMatcher, options?: TextOptions) {
        return this.#byAttribute('getByTitle', 'title', text, options);
    }
    getByTestId(id: TextMatcher) {
        return this.#with(call('getByTestId', quote(id)), elements =>
            inside(
                elements,
                element =>
                    element instanceof HTMLElement &&
                    element.dataset.testid !== undefined &&
                    fits(element.dataset.testid, id, true),
            ),
        );
    }

    locator(selector: string | Locator, options?: FilterOptions): Locator {
        const found =
            typeof selector === 'string'
                ? this.#with(call('locator', quote(selector)), elements =>
                      elements.flatMap(element => [...element.querySelectorAll(selector)]),
                  )
                : new Locator(this.#host, [...this.#steps, ...selector.#steps]);
        return options ? found.filter(options) : found;
    }

    filter(options: FilterOptions) {
        const {hasText, hasNotText, has, hasNot, visible} = options;
        const holds = (element: Element, part: Locator) =>
            part.#steps.reduce<Element[]>((found, step) => step.find(found), [element]).length > 0;
        const shown = {...options, has: has && `${has}`, hasNot: hasNot && `${hasNot}`};
        const text = describeOptions({...shown, has: undefined, hasNot: undefined}).replace(/^\{ | \}$/g, '');
        const parts = [text, has && `has: ${has}`, hasNot && `hasNot: ${hasNot}`].filter(Boolean).join(', ');
        return this.#with(`filter({ ${parts} })`, elements =>
            elements.filter(
                element =>
                    (hasText === undefined || fits(normalize(element.textContent), hasText)) &&
                    (hasNotText === undefined || !fits(normalize(element.textContent), hasNotText)) &&
                    (!has || holds(element, has)) &&
                    (!hasNot || !holds(element, hasNot)) &&
                    (visible === undefined || isVisible(element) === visible),
            ),
        );
    }

    first() {
        return this.#with('first()', elements => elements.slice(0, 1));
    }
    last() {
        return this.#with('last()', elements => elements.slice(-1));
    }
    nth(index: number) {
        return this.#with(`nth(${index})`, elements => elements.slice(index, index === -1 ? undefined : index + 1));
    }
    and(other: Locator) {
        return this.#with(`and(${other})`, elements => {
            const others = other.elements();
            return elements.filter(element => others.includes(element as HTMLElement));
        });
    }
    or(other: Locator) {
        return this.#with(`or(${other})`, elements => [...elements, ...other.elements()]);
    }

    async count() {
        return this.elements().length;
    }
    async all() {
        return this.elements().map((_, index) => this.nth(index));
    }
    async allTextContents() {
        return this.elements().map(element => element.textContent ?? '');
    }
    async allInnerTexts() {
        return this.elements().map(element => element.innerText);
    }
    async isVisible() {
        const element = this.single();
        return element !== undefined && isVisible(element);
    }
    async isHidden() {
        return !(await this.isVisible());
    }

    /** Waits until the element exists and reads something from it. */
    async #read<T>(name: string, read: (element: HTMLElement) => T): Promise<T> {
        const element = await poll(() => this.single(), this.#host.actionTimeout);
        if (!element) throw this.#timeoutError(name, this.#host.actionTimeout, [`waiting for ${this}`]);
        return read(element);
    }
    textContent = () => this.#read('textContent', element => element.textContent);
    innerText = () => this.#read('innerText', element => element.innerText);
    inputValue = () => this.#read('inputValue', element => (element as HTMLInputElement).value);
    getAttribute = (name: string) => this.#read('getAttribute', element => element.getAttribute(name));
    isEnabled = () => this.#read('isEnabled', element => !isDisabled(element));
    isDisabled = () => this.#read('isDisabled', element => isDisabled(element));
    isChecked = () => this.#read('isChecked', element => (element as HTMLInputElement).checked);
    evaluate = <T, A>(action: (element: HTMLElement, value: A) => T, value: A) =>
        this.#read('evaluate', element => action(element, value));

    async waitFor({
        state = 'visible',
        timeout = this.#host.actionTimeout,
    }: {state?: 'visible' | 'hidden' | 'attached' | 'detached'; timeout?: number} = {}) {
        const done = await poll(() => {
            const element = this.single();
            const isReady = {
                visible: element !== undefined && isVisible(element),
                hidden: element === undefined || !isVisible(element),
                attached: element !== undefined,
                detached: element === undefined,
            }[state];
            return isReady || undefined;
        }, timeout);
        if (!done) throw this.#timeoutError('waitFor', timeout, [`waiting for ${this} to be ${state}`]);
    }

    #timeoutError(name: string, timeout: number, notes: Iterable<string>) {
        const error = new Error(
            `locator.${name}: Timeout ${timeout}ms exceeded.\nCall log:\n${[...notes].map(note => `  - ${note}`).join('\n')}`,
        );
        error.name = 'TimeoutError';
        return error;
    }

    /** An act waits until a person could do it: the element is there, still, switched on and not covered. */
    async #act(
        name: string,
        args: string,
        action: (element: HTMLElement) => void | Promise<void>,
        {timeout = this.#host.actionTimeout, force = false}: ActionOptions = {},
        needsText = false,
    ) {
        const {log, robot} = this.#host;
        await log.run(`${this}.${name}(${args})`, async () => {
            const notes = new Set([`waiting for ${this}`]);
            let last = '';
            const ready = await poll(() => {
                const element = this.single(name);
                if (!element) return undefined;
                if (force) return element;
                const reason = findObstacle(element, needsText);
                const {x, y, width, height} = element.getBoundingClientRect();
                const place = [x, y, width, height].join(' ');
                const isStill = place === last;
                last = place;
                if (reason) notes.add(reason);
                return !reason && isStill ? element : undefined;
            }, timeout);
            if (!ready) throw this.#timeoutError(name, timeout, notes);
            await robot.goTo(ready);
            await action(ready.isConnected ? ready : (this.single() ?? ready));
            await pause(0);
        });
    }

    click(options?: ActionOptions) {
        return this.#act('click', '', element => this.#host.robot.click(element), options);
    }
    dblclick(options?: ActionOptions) {
        return this.#act(
            'dblclick',
            '',
            element => {
                this.#host.robot.click(element);
                this.#host.robot.click(element);
                element.dispatchEvent(new MouseEvent('dblclick', {bubbles: true}));
            },
            options,
        );
    }
    hover(options?: ActionOptions) {
        return this.#act(
            'hover',
            '',
            element => {
                for (const type of ['pointerover', 'mouseover', 'mousemove'])
                    element.dispatchEvent(new MouseEvent(type, {bubbles: true}));
                for (const type of ['pointerenter', 'mouseenter']) element.dispatchEvent(new MouseEvent(type));
            },
            options,
        );
    }
    fill(value: string, options?: ActionOptions) {
        return this.#act('fill', quote(value), element => setText(element, value), options, true);
    }
    clear(options?: ActionOptions) {
        return this.#act('clear', '', element => setText(element, ''), options, true);
    }
    pressSequentially(text: string, options?: ActionOptions & {delay?: number}) {
        return this.#act('pressSequentially', quote(text), element => typeText(element, text, options?.delay), options);
    }
    press(key: string, options?: ActionOptions) {
        return this.#act(
            'press',
            quote(key),
            element => {
                element.focus();
                pressKey(element, key);
            },
            options,
        );
    }
    focus(options?: ActionOptions) {
        return this.#act('focus', '', element => element.focus(), {...options, force: true});
    }
    blur(options?: ActionOptions) {
        return this.#act('blur', '', element => element.blur(), {...options, force: true});
    }
    check(options?: ActionOptions) {
        return this.#act('check', '', element => setChecked(element, true), options);
    }
    uncheck(options?: ActionOptions) {
        return this.#act('uncheck', '', element => setChecked(element, false), options);
    }
    setChecked(checked: boolean, options?: ActionOptions) {
        return this.#act('setChecked', String(checked), element => setChecked(element, checked), options);
    }
    selectOption(value: string | {label?: string; value?: string; index?: number}, options?: ActionOptions) {
        const text = typeof value === 'string' ? quote(value) : describeOptions(value);
        return this.#act(
            'selectOption',
            text,
            element => {
                if (!(element instanceof HTMLSelectElement)) throw new Error('Element is not a <select> element');
                const wanted = [...element.options].find((option, index) =>
                    typeof value === 'string'
                        ? option.value === value || normalize(option.label) === value
                        : (value.value === undefined || option.value === value.value) &&
                          (value.label === undefined || normalize(option.label) === value.label) &&
                          (value.index === undefined || index === value.index),
                );
                if (!wanted) throw new Error(`locator.selectOption: did not find some options: ${text}`);
                element.value = wanted.value;
                for (const type of ['input', 'change']) element.dispatchEvent(new Event(type, {bubbles: true}));
            },
            options,
        );
    }
}

function findObstacle(element: HTMLElement, needsText: boolean): string | undefined {
    if (!isVisible(element)) return 'element is not visible';
    if (isDisabled(element)) return 'element is not enabled';
    if (needsText) {
        if (!element.matches('input, textarea, select, [contenteditable]'))
            throw new Error('Element is not an <input>, <textarea>, <select> or [contenteditable]');
        return element.matches(':read-only') ? 'element is not editable' : undefined;
    }
    const {left, top, width, height} = element.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    // Nothing is there when the element is outside the window: a real browser would scroll to it.
    const isFree = !hit || element.contains(hit) || hit.contains(element) || hit.closest('label')?.control === element;
    return isFree ? undefined : `${preview(hit)} intercepts pointer events`;
}
