import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

// CF-2228: the DOMPurify advisories accepted in Docs/CF-2228_DOMPURIFY.md apply only with SAFE_FOR_TEMPLATES.
const monacoEsm = fileURLToPath(new URL('../../../../node_modules/monaco-editor/esm', import.meta.url));
const appSource = fileURLToPath(new URL('../../src', import.meta.url));

const scripts = directory =>
    readdirSync(directory, {recursive: true})
        .filter(path => /\.(?:js|ts|tsx)$/.test(path))
        .map(path => join(directory, path));

test('neither Monaco nor the application turns on SAFE_FOR_TEMPLATES', () => {
    const files = [...scripts(monacoEsm), ...scripts(appSource)].filter(
        // The bundled copy of DOMPurify only declares the option; it is off by default.
        path => !path.endsWith(join('dompurify', 'dompurify.js')),
    );
    assert.ok(files.length > 100);
    assert.deepEqual(
        files.filter(path => readFileSync(path, 'utf8').includes('SAFE_FOR_TEMPLATES')),
        [],
    );
});
