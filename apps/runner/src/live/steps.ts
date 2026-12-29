const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
/** Lets a framework draw the change; hidden frames get no animation frames. */
const redrawMs = 30;
const sliceMs = 25;
const minSlices = 8;

/**
 * Waits in short slices. When a slow computer freezes the page, one long timer would be due at once,
 * ahead of the timers that the program is only about to start; so a few slices pass even after the time is up.
 */
async function waitFor(ms: number) {
    const end = performance.now() + ms;
    const least = Math.min(minSlices, Math.ceil(ms / sliceMs));
    for (let slice = 0; slice < least || performance.now() < end; slice++)
        await pause(Math.min(sliceMs, Math.max(end - performance.now(), 0)));
    await pause(redrawMs);
}

/** React keeps its own copy of the value, so the change must look like one made by the browser. */
function setValue(element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) {
    const prototype =
        element instanceof HTMLSelectElement
            ? HTMLSelectElement.prototype
            : element instanceof HTMLTextAreaElement
              ? HTMLTextAreaElement.prototype
              : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(element, value);
    element.dispatchEvent(new Event('input', {bubbles: true}));
    element.dispatchEvent(new Event('change', {bubbles: true}));
}

/** Does one act of a person. Returns false when there is nothing to act on. */
export async function doStep(step: string): Promise<boolean> {
    const [, action, rest] = /^(\w+) (.+)$/.exec(step) ?? [];
    if (action === 'wait') {
        await waitFor(Number(rest));
        return true;
    }
    // `press input Enter` and `type #name = Мира`: the selector itself may contain spaces and `=`.
    const parts = {type: /^(.+?) = (.*)$/, press: /^(.+) (\S+)$/, click: /^(.+)$/}[action]?.exec(rest);
    if (!parts) throw new Error(`Unknown step: ${step}`);
    const [, selector, value] = parts;
    const element = document.querySelector<HTMLElement>(selector);
    if (!element) return false;
    if (action === 'click') element.click();
    else if (action === 'type') setValue(element as HTMLInputElement, value);
    else if (action === 'press') {
        element.dispatchEvent(new KeyboardEvent('keydown', {key: value, bubbles: true, cancelable: true}));
        element.dispatchEvent(new KeyboardEvent('keyup', {key: value, bubbles: true}));
        const form = element.closest('form');
        if (value === 'Enter' && form && element instanceof HTMLInputElement) form.requestSubmit();
    }
    await pause(redrawMs);
    return true;
}

export const settle = () => pause(redrawMs);
