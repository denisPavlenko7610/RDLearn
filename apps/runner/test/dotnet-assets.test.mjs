import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {dotnetAssets, dotnetBase} from '../dotnet-assets.ts';

test('the address of the runtime changes with its content, and every file gets it', t => {
    const directory = mkdtempSync(join(tmpdir(), 'rdlearn-dotnet-'));
    t.after(() => rmSync(directory, {recursive: true}));
    writeFileSync(join(directory, 'dotnet.js'), 'one');
    writeFileSync(join(directory, 'System.Runtime.wasm'), 'two');
    const base = dotnetBase('dotnet', directory);
    assert.match(base, /^dotnet\/[0-9a-f]{12}$/);
    assert.equal(dotnetBase('dotnet', directory), base);

    const files = [];
    dotnetAssets(base, directory).generateBundle.call({emitFile: ({fileName}) => files.push(fileName)});
    assert.deepEqual(files.sort(), [`${base}/System.Runtime.wasm`, `${base}/dotnet.js`]);

    writeFileSync(join(directory, 'dotnet.js'), 'changed');
    assert.notEqual(dotnetBase('dotnet', directory), base);
});
