/** Shows an HTML page and runs its scripts in order, as a browser does while it reads the page. */
export async function showHtml(source: string) {
    const page = new DOMParser().parseFromString(source, 'text/html');
    document.head.append(...[...page.querySelectorAll('head style')].map((style) => document.importNode(style, true)));
    for (const {name, value} of page.body.attributes) document.body.setAttribute(name, value);
    document.body.append(...[...page.body.childNodes].map((node) => document.importNode(node, true)));
    const scripts = [...page.querySelectorAll('script')];
    document.body.querySelectorAll('script').forEach((script) => script.remove());
    // A module waits for the whole page, so it also runs after the ordinary scripts.
    for (const script of scripts.filter((item) => item.type !== 'module')) (0, eval)(script.textContent ?? '');
    for (const script of scripts.filter((item) => item.type === 'module')) {
        await (0, eval)(`(async () => {"use strict";\n${script.textContent ?? ''}\n})()`);
    }
    document.dispatchEvent(new Event('DOMContentLoaded', {bubbles: true}));
}
