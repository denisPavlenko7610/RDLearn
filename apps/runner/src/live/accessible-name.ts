const normalize = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

/** Text of the element where a picture speaks by its `alt` and hidden parts keep silent. */
function readText(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
    if (!(node instanceof Element) || node.getAttribute('aria-hidden') === 'true' || node.hasAttribute('hidden'))
        return '';
    if (node.hasAttribute('aria-label')) return ` ${node.getAttribute('aria-label')} `;
    if (node instanceof HTMLImageElement) return ` ${node.alt} `;
    if (node instanceof HTMLInputElement || node instanceof HTMLSelectElement || node instanceof HTMLTextAreaElement)
        return '';
    return [...node.childNodes].map(readText).join('');
}

/** A short form of the W3C rules: enough for the pages of the lessons. */
export function toAccessibleName(element: Element): string {
    const byId = (element.getAttribute('aria-labelledby') ?? '')
        .split(/\s+/)
        .filter(Boolean)
        .map(id => element.ownerDocument.getElementById(id)?.textContent)
        .join(' ');
    if (normalize(byId)) return normalize(byId);
    if (normalize(element.getAttribute('aria-label'))) return normalize(element.getAttribute('aria-label'));
    if (element instanceof HTMLInputElement && ['button', 'submit', 'reset'].includes(element.type))
        return element.value;
    if (
        element instanceof HTMLInputElement ||
        element instanceof HTMLSelectElement ||
        element instanceof HTMLTextAreaElement
    ) {
        const labels = [...(element.labels ?? [])].map(readText).join(' ');
        return normalize(labels) || normalize(element.title) || normalize(element.getAttribute('placeholder'));
    }
    if (element instanceof HTMLImageElement) return normalize(element.alt);
    // These get a name only from their author, not from what is inside.
    if (
        element.matches(
            'ul, ol, table, nav, main, form, dialog, article, [role="dialog"], [role="alert"], [role="status"], output, p',
        )
    )
        return normalize(element.getAttribute('title'));
    return normalize(readText(element)) || normalize(element.getAttribute('title'));
}
