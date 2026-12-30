/** Draws an HTML page in this document and returns its scripts: ordinary ones first, then modules, as a browser runs them. */
export function drawHtml(source: string): {ordinary: string[]; modules: string[]; title: string} {
    const page = new DOMParser().parseFromString(source, 'text/html');
    document.head.append(...[...page.querySelectorAll('head style')].map(style => document.importNode(style, true)));
    for (const {name, value} of page.body.attributes) document.body.setAttribute(name, value);
    document.body.append(...[...page.body.childNodes].map(node => document.importNode(node, true)));
    const scripts = [...page.querySelectorAll('script')];
    document.body.querySelectorAll('script').forEach(script => script.remove());
    const texts = (isModule: boolean) =>
        scripts.filter(script => (script.type === 'module') === isModule).map(script => script.textContent ?? '');
    return {ordinary: texts(false), modules: texts(true), title: page.title};
}

export const runOrdinary = (script: string): unknown => (0, eval)(script);
export const runModule = (script: string): Promise<void> => (0, eval)(`(async () => {"use strict";\n${script}\n})()`);

/** Shows an HTML page and runs its scripts in order. A module waits for the whole page, so it runs after the others. */
export async function showHtml(source: string) {
    const {ordinary, modules} = drawHtml(source);
    ordinary.forEach(runOrdinary);
    for (const script of modules) await runModule(script);
    document.dispatchEvent(new Event('DOMContentLoaded', {bubbles: true}));
}
