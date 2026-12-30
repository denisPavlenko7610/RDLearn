import {testKit} from '../../../../packages/test-kit/test-kit.ts';
import type {SourceFile} from './files.ts';
import {runFiles, toScript} from './modules.ts';
import {createTestPanel, type TestResult} from './test-panel.ts';
import {cleanup, createStage, render, userActions, waitFor, within} from './testing-library.ts';

type Kit = {afterEach: (action: () => void) => void} & Record<string, unknown>;

export const isTestFile = ({name}: SourceFile) => /\.test\.\w+$/.test(name);

/** Runs the test file of the lesson and writes its results under the component. */
export function runComponentTests(files: readonly SourceFile[], libraries: Readonly<Record<string, unknown>>) {
    const panel = createTestPanel(document.body);
    const stage = createStage();
    let uncaught: unknown;
    const kit = (new Function(`return ${testKit}`)() as (report: (result: TestResult | null) => void) => Kit)(result =>
        result ? panel.add(result) : panel.finish(),
    );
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
