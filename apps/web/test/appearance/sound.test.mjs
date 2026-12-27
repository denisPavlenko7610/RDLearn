import assert from 'node:assert/strict';
import {test} from 'node:test';
import {hasSoundPreference, playSound, readSoundEnabled, saveSoundEnabled} from '../../src/appearance/sound.ts';

function createStorage(initial = {}) {
    const values = new Map(Object.entries(initial));
    return {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
    };
}

test('sound is off by default and invalid stored values stay off', () => {
    const storage = createStorage();
    assert.equal(readSoundEnabled(storage), false);
    assert.equal(hasSoundPreference(storage), false);
    assert.equal(readSoundEnabled(createStorage({'rdlearn.sound': 'unknown'})), false);
});

test('does not create an audio element while sound is disabled', () => {
    let created = 0;

    assert.equal(
        playSound('success', {
            enabled: false,
            createAudio: () => {
                created += 1;
                throw new Error('Audio must not be created when disabled.');
            },
        }),
        false,
    );
    assert.equal(created, 0);
});

test('sound preference persists for the next page load', () => {
    const storage = createStorage();

    saveSoundEnabled(true, storage);
    assert.equal(readSoundEnabled(storage), true);

    saveSoundEnabled(false, storage);
    assert.equal(readSoundEnabled(storage), false);
    assert.equal(hasSoundPreference(storage), true);
});

test('stops the previous sound and ignores a rejected play promise', async () => {
    const audios = [];
    const createAudio = () => {
        const audio = {
            currentTime: 0,
            pauses: 0,
            play() {
                return Promise.reject(new Error('Autoplay was blocked.'));
            },
            pause() {
                this.pauses += 1;
            },
        };
        audios.push(audio);
        return audio;
    };

    assert.equal(playSound('success', {enabled: true, createAudio}), true);
    assert.equal(playSound('hint', {enabled: true, createAudio}), true);
    await new Promise(resolve => setImmediate(resolve));

    assert.equal(audios[0].pauses, 1);
    assert.equal(audios[1].currentTime, 0);
});

test('sound stays off when browser storage is unavailable', () => {
    const storage = {
        getItem() {
            throw new Error('Storage unavailable');
        },
        setItem() {
            throw new Error('Storage unavailable');
        },
    };

    assert.equal(readSoundEnabled(storage), false);
    assert.doesNotThrow(() => saveSoundEnabled(true, storage));
});
