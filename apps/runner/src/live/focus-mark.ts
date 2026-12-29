const mark = 'data-focused';

/** A hidden frame never gets the focus, so `:focus` matches nothing there. Goals look for `[data-focused]` instead. */
export function markFocus() {
    const {focus} = HTMLElement.prototype;
    HTMLElement.prototype.focus = function (this: HTMLElement, options?: FocusOptions) {
        document.querySelectorAll(`[${mark}]`).forEach(element => element.removeAttribute(mark));
        this.setAttribute(mark, '');
        focus.call(this, options);
    };
}
