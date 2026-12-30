import {pause} from './clock.ts';

/** Frameworks keep their own copy of the value, so the change must look like one made by the browser. */
function write(element: HTMLElement, value: string) {
    if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
        const {prototype} = element instanceof HTMLInputElement ? HTMLInputElement : HTMLTextAreaElement;
        Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(element, value);
    } else element.textContent = value;
    element.dispatchEvent(new Event('input', {bubbles: true}));
}

const tell = (element: Element, type: string, key: string) =>
    element.dispatchEvent(new KeyboardEvent(type, {key, bubbles: true, cancelable: true}));

export function setText(element: HTMLElement, value: string) {
    if (element instanceof HTMLInputElement && element.type === 'number' && value !== '' && Number.isNaN(Number(value)))
        throw new Error('Cannot type text into input[type=number]');
    element.focus();
    write(element, value);
    element.dispatchEvent(new Event('change', {bubbles: true}));
}

export function setChecked(element: HTMLElement, checked: boolean) {
    const box = element instanceof HTMLLabelElement ? element.control : element;
    const read = () => (box instanceof HTMLInputElement ? box.checked : box?.getAttribute('aria-checked') === 'true');
    if (!(box instanceof HTMLInputElement) && !box?.hasAttribute('aria-checked'))
        throw new Error('Not a checkbox or radio button');
    if (read() === checked) return;
    box!.click();
    if (read() !== checked) throw new Error('Clicking the checkbox did not change its state');
}

const stops = 'a[href], button, input, select, textarea, [tabindex="0"]';
function moveFocus(from: Element, back: boolean) {
    const reachable = [...document.body.querySelectorAll<HTMLElement>(stops)].filter(
        element => !element.matches(':disabled') && element.tabIndex >= 0 && element.getClientRects().length > 0,
    );
    const next = reachable.indexOf(from as HTMLElement) + (back ? -1 : 1);
    reachable.at(next % reachable.length)?.focus();
}

/** One key with everything that a browser does after it. */
export function pressKey(element: Element, text: string) {
    const parts = text.split('+');
    const key = text === '+' ? '+' : parts.pop()!;
    const name = key === 'Space' ? ' ' : key;
    if (tell(element, 'keydown', name)) {
        const field =
            element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement ? element : undefined;
        const holdsText = field && !field.matches('[type=checkbox], [type=radio], [type=button], [type=submit]');
        if (name === 'Tab') moveFocus(element, parts.includes('Shift'));
        else if (name === 'Enter' && element instanceof HTMLInputElement) element.form?.requestSubmit();
        else if (holdsText && name === 'Backspace') write(field, field.value.slice(0, -1));
        else if (holdsText && name.length === 1) write(field, field.value + name);
        else if ((name === 'Enter' || name === ' ') && element.matches('button, a[href], summary, input'))
            (element as HTMLElement).click();
    }
    tell(element, 'keyup', name);
}

export async function typeText(element: HTMLElement, text: string, delay = 0) {
    element.focus();
    for (const letter of text) {
        pressKey(element, letter);
        await pause(delay);
    }
}
