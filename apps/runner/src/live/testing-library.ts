import * as React from 'react';
import {flushSync} from 'react-dom';
import {createRoot, type Root} from 'react-dom/client';
import {toAccessibleName} from './accessible-name.ts';

/** The part of React Testing Library and user-event that the lessons use. The real one needs a development build of React. */
const pause = globalThis.setTimeout;
const later = (ms = 0) => new Promise(resolve => pause(resolve, ms));

const roots = new Map<HTMLElement, Root>();
const normalize = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
type Matcher = string | RegExp;
type Name = {name?: Matcher; level?: number; checked?: boolean};
const fits = (text: string, wanted: Matcher) => (typeof wanted === 'string' ? text === wanted : wanted.test(text));
const quote = (wanted: Matcher) => (typeof wanted === 'string' ? `"${wanted}"` : String(wanted));

/** Tests draw here, away from the component that the page already shows. */
export function createStage() {
    const stage = document.createElement('div');
    stage.id = 'test-stage';
    document.body.append(stage);
    return stage;
}

const inputRoles: Record<string, string> = {
    checkbox: 'checkbox',
    radio: 'radio',
    range: 'slider',
    number: 'spinbutton',
    search: 'searchbox',
    button: 'button',
    submit: 'button',
    reset: 'button',
    text: 'textbox',
    email: 'textbox',
    tel: 'textbox',
    url: 'textbox',
};
const tagRoles: Record<string, string> = {
    BUTTON: 'button',
    TEXTAREA: 'textbox',
    SELECT: 'combobox',
    OPTION: 'option',
    UL: 'list',
    OL: 'list',
    LI: 'listitem',
    NAV: 'navigation',
    MAIN: 'main',
    ARTICLE: 'article',
    DIALOG: 'dialog',
    TABLE: 'table',
    TR: 'row',
    TD: 'cell',
    TH: 'columnheader',
    HR: 'separator',
    OUTPUT: 'status',
    PROGRESS: 'progressbar',
    P: 'paragraph',
};

function readRole(element: Element): string | undefined {
    const own = element.getAttribute('role');
    if (own) return own;
    if (/^H[1-6]$/.test(element.tagName)) return 'heading';
    if (element instanceof HTMLInputElement) return inputRoles[element.type];
    if (element instanceof HTMLAnchorElement) return element.hasAttribute('href') ? 'link' : undefined;
    if (element instanceof HTMLImageElement) return element.alt === '' ? 'presentation' : 'img';
    if (element instanceof HTMLFormElement) return toAccessibleName(element) ? 'form' : undefined;
    return tagRoles[element.tagName];
}

function isReachable(element: Element): boolean {
    for (let node: Element | null = element; node; node = node.parentElement) {
        if (node.getAttribute('aria-hidden') === 'true') return false;
        const {display, visibility} = getComputedStyle(node);
        if (display === 'none' || visibility === 'hidden') return false;
    }
    return true;
}

const all = (scope: Element) => [...scope.querySelectorAll<HTMLElement>('*')];

/** The text that belongs to the element itself, not to its children. */
const ownText = (element: Element) =>
    normalize(
        [...element.childNodes]
            .filter(node => node.nodeType === Node.TEXT_NODE)
            .map(node => node.textContent)
            .join(''),
    );

function describeRoles(scope: Element) {
    const lines = all(scope).flatMap(element => {
        const role = readRole(element);
        return role && role !== 'paragraph' && isReachable(element) ? [`${role} "${toAccessibleName(element)}"`] : [];
    });
    return lines.length ? `На странице есть: ${lines.join(', ')}.` : 'На странице нет элементов с ролью.';
}

type Query = {
    find: (scope: Element, wanted: never, options?: never) => HTMLElement[];
    describe: (wanted: never, options?: never) => string;
};

const queries = {
    Role: {
        find: (scope: Element, role: string, {name, level, checked}: Name = {}) =>
            all(scope).filter(
                element =>
                    readRole(element) === role &&
                    (level === undefined || element.tagName === `H${level}`) &&
                    (checked === undefined || (element as HTMLInputElement).checked === checked) &&
                    isReachable(element) &&
                    (name === undefined || fits(toAccessibleName(element), name)),
            ),
        describe: (role: string, {name}: Name = {}) =>
            `an accessible element with the role "${role}"${name === undefined ? '' : ` and name ${quote(name)}`}`,
    },
    Text: {
        find: (scope: Element, text: Matcher) => all(scope).filter(element => fits(ownText(element), text)),
        describe: (text: Matcher) => `an element with the text: ${quote(text)}`,
    },
    LabelText: {
        find: (scope: Element, text: Matcher) =>
            all(scope).filter(
                element =>
                    (element.matches('input, select, textarea, meter, progress, output') ||
                        element.hasAttribute('aria-label')) &&
                    fits(toAccessibleName(element), text),
            ),
        describe: (text: Matcher) => `a label with the text of: ${quote(text)}`,
    },
    PlaceholderText: {
        find: (scope: Element, text: Matcher) =>
            all(scope).filter(element => fits(element.getAttribute('placeholder') ?? '', text)),
        describe: (text: Matcher) => `an element with the placeholder text of: ${quote(text)}`,
    },
    TestId: {
        find: (scope: Element, id: Matcher) => all(scope).filter(element => fits(element.dataset.testid ?? '', id)),
        describe: (id: Matcher) => `an element by: [data-testid=${quote(id)}]`,
    },
} as unknown as Record<string, Query>;

export class TestingLibraryError extends Error {
    name = 'TestingLibraryElementError';
}

export async function waitFor<T>(action: () => T | Promise<T>, {timeout = 1000, interval = 20} = {}): Promise<T> {
    const end = performance.now() + timeout;
    for (;;) {
        try {
            return await action();
        } catch (error) {
            if (performance.now() >= end) throw error;
        }
        await later(interval);
    }
}

export function within(scope: Element) {
    const bound: Record<string, unknown> = {};
    for (const [kind, {find, describe}] of Object.entries(queries)) {
        const search = (...args: unknown[]) => find(scope, ...(args as [never, never]));
        const explain = (...args: unknown[]) => describe(...(args as [never, never]));
        const many = (...args: unknown[]) => {
            const found = search(...args);
            if (!found.length)
                throw new TestingLibraryError(`Unable to find ${explain(...args)}. ${describeRoles(scope)}`);
            return found;
        };
        const single = (found: HTMLElement[], args: unknown[]) => {
            if (found.length > 1)
                throw new TestingLibraryError(`Found multiple elements: ${found.length} × ${explain(...args)}`);
            return found[0] ?? null;
        };
        const one = (...args: unknown[]) => single(many(...args), args);
        bound[`getBy${kind}`] = one;
        bound[`getAllBy${kind}`] = many;
        bound[`queryBy${kind}`] = (...args: unknown[]) => single(search(...args), args);
        bound[`queryAllBy${kind}`] = search;
        bound[`findBy${kind}`] = (...args: unknown[]) => waitFor(() => one(...args));
        bound[`findAllBy${kind}`] = (...args: unknown[]) => waitFor(() => many(...args));
    }
    return bound;
}

export function render(stage: HTMLElement, element: React.ReactNode, onError: (error: unknown) => void) {
    const container = document.createElement('div');
    stage.append(container);
    const root = createRoot(container, {onUncaughtError: onError});
    roots.set(container, root);
    const draw = (next: React.ReactNode) => flushSync(() => root.render(next));
    draw(element);
    return {
        container,
        rerender: draw,
        unmount: () => {
            flushSync(() => root.unmount());
            roots.delete(container);
        },
        ...within(container),
    };
}

export function cleanup() {
    for (const [container, root] of roots) {
        flushSync(() => root.unmount());
        container.remove();
    }
    roots.clear();
}

/** React keeps its own copy of the value, so the change must look like one made by the browser. */
function write(element: HTMLInputElement | HTMLTextAreaElement, value: string) {
    const prototype =
        element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(element, value);
    element.dispatchEvent(new Event('input', {bubbles: true}));
}

/** A browser may refuse to focus a frame that nobody has clicked yet, so the last touched element is remembered too. */
let touched: HTMLElement | undefined;
function focus(element: HTMLElement) {
    element.focus();
    touched = element;
}
function findFocused(): Element {
    const {activeElement, body} = document;
    if (activeElement && activeElement !== body) return activeElement;
    return touched?.isConnected ? touched : body;
}

const isDisabled = (element: Element) => element.matches(':disabled');

export const userActions = {
    async click(element: HTMLElement) {
        for (const type of ['pointerdown', 'mousedown']) element.dispatchEvent(new MouseEvent(type, {bubbles: true}));
        if (!isDisabled(element)) {
            focus(element);
            element.dispatchEvent(new MouseEvent('mouseup', {bubbles: true}));
            element.click();
        }
        await later();
    },
    async dblClick(element: HTMLElement) {
        await userActions.click(element);
        await userActions.click(element);
        element.dispatchEvent(new MouseEvent('dblclick', {bubbles: true}));
        await later();
    },
    async type(element: HTMLElement, text: string) {
        await userActions.click(element);
        await userActions.keyboard(text);
    },
    async clear(element: HTMLElement) {
        if (isDisabled(element)) throw new Error('`clear()` is only supported on editable elements.');
        focus(element);
        write(element as HTMLInputElement, '');
        await later();
    },
    /** `{Enter}` is a key, everything else is typed letter by letter. */
    async keyboard(text: string) {
        for (const [part] of text.matchAll(/\{\w+\}|[^]/g)) {
            const key = part.length > 1 ? part.slice(1, -1) : part;
            const target = findFocused();
            const goesOn = target.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
            const field =
                target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement ? target : undefined;
            if (goesOn && field && !isDisabled(field)) {
                if (key === 'Enter' && field instanceof HTMLInputElement) field.form?.requestSubmit();
                else if (key === 'Backspace') write(field, field.value.slice(0, -1));
                else if (part.length === 1) write(field, field.value + key);
            } else if (goesOn && (key === 'Enter' || key === ' ') && target instanceof HTMLButtonElement)
                target.click();
            target.dispatchEvent(new KeyboardEvent('keyup', {key, bubbles: true}));
            await later();
        }
    },
    async tab() {
        const stops = [
            ...document.querySelectorAll<HTMLElement>(
                '#test-stage :is(a[href], button, input, select, textarea, [tabindex="0"]):not(:disabled)',
            ),
        ];
        const next = stops[(stops.indexOf(findFocused() as HTMLElement) + 1) % stops.length];
        if (next) focus(next);
        await later();
    },
    async selectOptions(element: HTMLElement, value: string) {
        const select = element as HTMLSelectElement;
        const option = [...select.options].find(item => item.value === value || normalize(item.textContent) === value);
        if (!option) throw new Error(`Value "${value}" not found in options`);
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, option.value);
        select.dispatchEvent(new Event('change', {bubbles: true}));
        await later();
    },
};
