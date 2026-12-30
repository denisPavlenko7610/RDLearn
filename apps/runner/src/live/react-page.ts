import * as React from 'react';
import * as ReactDOM from 'react-dom';
import {createRoot, type RootOptions} from 'react-dom/client';
import * as jsxRuntime from 'react/jsx-runtime';
import {addBaseStyle} from './base-style.ts';
import {isTestFile, runComponentTests} from './component-tests.ts';
import {splitFiles} from './files.ts';
import {runFiles, toScript} from './modules.ts';
import {SourceError} from './source-error.ts';

const libraries = {react: React, 'react-dom': ReactDOM, 'react/jsx-runtime': jsxRuntime};

/** Draws the component that the first file exports by default; a file like `App.test.tsx` is run after that. */
export function showReact(source: string, onError: (error: unknown) => void) {
    addBaseStyle();
    const files = splitFiles(source, 'App.tsx');
    const {default: App} = runFiles(files, file => toScript(file, ['jsx']), libraries);
    if (typeof App !== 'function') throw new SourceError('Не хватает export default у компонента.');
    const host = document.createElement('div');
    host.id = 'root';
    document.body.append(host);
    const options: RootOptions = {onUncaughtError: onError};
    const root = createRoot(host, options);
    ReactDOM.flushSync(() => root.render(React.createElement(App as React.FunctionComponent)));
    if (files.some(isTestFile)) runComponentTests(files, libraries);
}
