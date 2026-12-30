import {testKit} from '../../../../packages/test-kit/test-kit.ts';
import type {SourceFile} from './files.ts';
import {runFiles, toScript} from './modules.ts';
import {cleanup, createStage, render, userActions, waitFor, within} from './testing-library.ts';

type Result = {name: string; status: 'passed' | 'failed' | 'skipped'; message?: string};
type Kit = {afterEach: (action: () => void) => void} & Record<string, unknown>;

export const isTestFile = ({name}: SourceFile) => /\.test\.\w+$/.test(name);

const style = `
#test-stage { position: absolute; left: 0; top: 0; width: 100%; opacity: 0; pointer-events: none; z-index: -1; }
#tests { margin: 1.5rem 0 0; padding: .75rem 1rem; border: 1px solid; border-radius: .5rem; }
#tests h2 { margin: 0 0 .5rem; font-size: 1rem; }
#tests ul { margin: 0; padding: 0; list-style: none; }
#tests li { margin: .25rem 0; }
#tests li[data-status='passed']::before { content: '✓ '; color: #16803c; font-weight: 700; }
#tests li[data-status='failed']::before { content: '✗ '; color: #c02637; font-weight: 700; }
#tests li[data-status='skipped']::before { content: '– '; }
#tests small { display: block; margin-left: 1.25rem; overflow-wrap: anywhere; font-family: monospace; }
#tests p { margin: .5rem 0 0; font-weight: 700; }
`;

/** Runs the test file of the lesson and writes its results under the component. */
export function runComponentTests(files: readonly SourceFile[], libraries: Readonly<Record<string, unknown>>) {
    const panel = document.createElement('section');
    panel.id = 'tests';
    panel.innerHTML = '<h2>Тесты</h2><ul></ul><p></p>';
    const sheet = document.createElement('style');
    sheet.textContent = style;
    document.head.append(sheet);
    document.body.append(panel);
    const stage = createStage();

    const results: Result[] = [];
    let uncaught: unknown;
    const finish = (result: Result | null) => {
        if (!result) {
            const count = (status: Result['status']) => results.filter(item => item.status === status).length;
            panel.querySelector('p')!.textContent = `Прошло ${count('passed')} из ${results.length - count('skipped')}`;
            return;
        }
        results.push(result);
        const item = document.createElement('li');
        item.dataset.status = result.status;
        const name = document.createElement('span');
        name.textContent = result.name;
        item.append(name);
        if (result.message) {
            const reason = document.createElement('small');
            reason.textContent = result.message;
            item.append(reason);
        }
        panel.querySelector('ul')!.append(item);
    };
    const kit = (new Function(`return ${testKit}`)() as (report: typeof finish) => Kit)(finish);
    kit.afterEach(() => {
        cleanup();
        const error = uncaught;
        uncaught = undefined;
        if (error) throw error;
    });

    const [tests] = files.filter(isTestFile);
    runFiles([tests, ...files.filter(file => file !== tests)], file => toScript(file, ['jsx']), {
        ...libraries,
        vitest: kit,
        '@testing-library/react': {
            render: (element: never) => render(stage, element, error => (uncaught ??= error)),
            screen: within(stage),
            within,
            waitFor,
            cleanup,
        },
        '@testing-library/user-event': {default: {setup: () => userActions, ...userActions}, __esModule: true},
    });
}
