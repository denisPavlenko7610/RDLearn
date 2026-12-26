import assert from 'node:assert/strict';
import {test} from 'node:test';
import {byteSkins, readByteSkin, saveByteSkin} from '../../src/appearance/byte-skin.ts';

test('the chosen skin of Byte is kept and an unknown one falls back to the first', () => {
    const values = new Map();
    const storage = {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)};
    assert.equal(readByteSkin(storage), byteSkins[0]);
    saveByteSkin('night', storage);
    assert.equal(readByteSkin(storage), 'night');
    values.set('rdlearn.byte', 'plaid');
    assert.equal(readByteSkin(storage), byteSkins[0]);
});
