import {toAccessibleName} from './accessible-name.ts';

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

/** The role that a screen reader tells; enough for the pages of the lessons. */
export function readRole(element: Element): string | undefined {
    const own = element.getAttribute('role');
    if (own) return own;
    if (/^H[1-6]$/.test(element.tagName)) return 'heading';
    if (element instanceof HTMLInputElement) return inputRoles[element.type];
    if (element instanceof HTMLAnchorElement) return element.hasAttribute('href') ? 'link' : undefined;
    if (element instanceof HTMLImageElement) return element.alt === '' ? 'presentation' : 'img';
    if (element instanceof HTMLFormElement) return toAccessibleName(element) ? 'form' : undefined;
    return tagRoles[element.tagName];
}

/** A screen reader does not see hidden elements. */
export function isReachable(element: Element): boolean {
    for (let node: Element | null = element; node; node = node.parentElement) {
        if (node.getAttribute('aria-hidden') === 'true') return false;
        const {display, visibility} = getComputedStyle(node);
        if (display === 'none' || visibility === 'hidden') return false;
    }
    return true;
}
