/** A calm look for components, so that a lesson about logic needs no styles. `:where` lets any rule of the learner win. */
const css = `
:where(body) { margin: 16px; color: #1c2333; font: 16px/1.5 system-ui, sans-serif; }
:where(h1, h2, h3) { margin: 0 0 8px; line-height: 1.25; }
:where(p) { margin: 8px 0; }
:where(button, input, select, textarea) { box-sizing: border-box; max-width: 100%; margin: 2px; border: 1px solid #8b93ad; border-radius: 8px; padding: 6px 12px; font: inherit; }
:where(button) { background: #ecebff; cursor: pointer; }
:where(button:hover) { background: #dcd9ff; }
:where(button:disabled) { opacity: 0.5; cursor: default; }
:where(input[type='checkbox'], input[type='radio']) { width: 18px; height: 18px; vertical-align: middle; }
:where(article, fieldset) { margin: 8px 0; border: 1px solid #c9cde0; border-radius: 10px; padding: 12px; }
`;

export function addBaseStyle() {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
}
