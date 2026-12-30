import {pause} from './clock.ts';

const moveMs = 350;
const lookMs = 250;

const style = `
#robot, #robot-frame { position: absolute; left: 0; top: 0; z-index: 2147483647; pointer-events: none; opacity: 0; }
#robot { width: 1.5rem; height: 1.5rem; transition: transform ${moveMs}ms ease, opacity 200ms; }
#robot-frame { border: 3px solid #e0378c; border-radius: .4rem; box-sizing: border-box; }
#robot-frame[data-result='passed'] { border-color: #16803c; }
#robot-frame[data-result='failed'] { border-color: #c02637; border-style: dashed; }
#robot[data-press] svg { transform: scale(.75); }
@media (prefers-reduced-motion: reduce) { #robot { transition: none; } }
`;

/** Clicks for the test. In a lesson it also shows where, with a pause for the eyes; a check has nobody to show to. */
export class Robot {
    readonly #isShown: boolean;
    readonly #pointer = document.createElement('div');
    readonly #frame = document.createElement('div');

    constructor(isShown: boolean) {
        this.#isShown = isShown;
        if (!isShown) return;
        const sheet = document.createElement('style');
        sheet.textContent = style;
        document.head.append(sheet);
        this.#pointer.id = 'robot';
        this.#pointer.setAttribute('aria-hidden', 'true');
        this.#pointer.innerHTML =
            '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M4 2l16 11-7 1.2L9.5 21z" fill="#e0378c" stroke="#fff" stroke-width="1.5"/></svg>';
        this.#frame.id = 'robot-frame';
        document.documentElement.append(this.#frame, this.#pointer);
    }

    #surround(element: Element, result = '') {
        const {left, top, width, height} = element.getBoundingClientRect();
        this.#frame.dataset.result = result;
        this.#frame.style.cssText = `opacity: 1; transform: translate(${left + scrollX - 4}px, ${top + scrollY - 4}px); width: ${width + 8}px; height: ${height + 8}px;`;
    }

    async goTo(element: Element) {
        if (!this.#isShown) return;
        const {left, top, width, height} = element.getBoundingClientRect();
        this.#pointer.style.cssText = `opacity: 1; transform: translate(${left + scrollX + Math.min(width / 2, 60)}px, ${top + scrollY + height / 2}px);`;
        await pause(moveMs);
        this.#surround(element);
        this.#pointer.dataset.press = '';
        await pause(lookMs);
        delete this.#pointer.dataset.press;
        this.#frame.style.opacity = '0';
    }

    /** Shows what an assertion looked at. */
    async look(element: Element | undefined, passed: boolean) {
        if (!this.#isShown || !element) return;
        this.#surround(element, passed ? 'passed' : 'failed');
        await pause(lookMs);
        this.#frame.style.opacity = '0';
    }

    rest() {
        this.#pointer.style.opacity = '0';
        this.#frame.style.opacity = '0';
    }

    click(element: HTMLElement) {
        for (const type of ['pointerdown', 'mousedown']) element.dispatchEvent(new MouseEvent(type, {bubbles: true}));
        const target = element.closest<HTMLElement>('button, a[href], input, select, textarea, [tabindex]');
        if (target) target.focus();
        else (document.activeElement as HTMLElement | null)?.blur();
        for (const type of ['pointerup', 'mouseup']) element.dispatchEvent(new MouseEvent(type, {bubbles: true}));
        element.click();
    }
}
