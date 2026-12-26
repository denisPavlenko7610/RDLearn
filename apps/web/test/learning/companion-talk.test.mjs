import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {test} from 'node:test';
import {
    companionNames,
    continueTalk,
    followCheck,
    takeReturn,
    getCompanionLine,
    hasCompanion,
    readTalkPositions,
    saveTalkPositions,
    startTalk,
} from '../../src/learning/story/companion-talk.ts';
import {messages} from '../../src/locales/index.ts';

const {crew} = messages.companions;
const events = ['ran', 'passed', 'failed', 'broken', 'crashed', 'stuck', 'struggle', 'fixed', 'returned'];
const moods = ['neutral', 'happy', 'laugh', 'thinking', 'surprised', 'worried', 'proud', 'shy'];

function createStorage(value = null) {
    return {
        getItem: () => value,
        setItem(_key, nextValue) {
            value = nextValue;
        },
    };
}

test('every character has a portrait for every mood', () => {
    for (const name of companionNames) {
        for (const mood of moods) {
            const file = new URL(`../../src/assets/characters/${name}/${name}-${mood}.webp`, import.meta.url);
            assert.ok(existsSync(file), `${name}-${mood}`);
        }
    }
});

test('every character has own stories and reactions to every result', () => {
    const texts = [];
    for (const name of companionNames) {
        const {chatter, reactions} = crew[name];
        assert.ok(chatter.length >= 10, name);
        assert.deepEqual(Object.keys(reactions).sort(), [...events].sort());
        for (const event of events) assert.ok(reactions[event].length >= 2, `${name} ${event}`);
        texts.push(...chatter.map(line => line.text), ...Object.values(reactions).flat());
    }
    for (const text of texts) {
        assert.ok(text.length <= 200, `Too long for the sidebar: ${text}`);
        assert.doesNotMatch(text, /[{}|]/);
    }
    assert.equal(new Set(texts).size, texts.length);
});

test('English words stay rare: no more than one line in ten', () => {
    for (const name of companionNames) {
        // Names such as Python start with a capital letter and do not count.
        const words = crew[name].chatter.map(({text}) => text.match(/(?<![A-Za-z])[a-z]{2,}/g)?.length ?? 0);
        assert.ok(Math.max(...words) <= 1, name);
        assert.ok(words.filter(Boolean).length <= Math.ceil(words.length / 10), name);
    }
});

test('neighbouring lessons open with different characters', () => {
    const speakers = companionNames.map(
        (_, index) => startTalk(`/learn/csharp-basic/cs-lesson-00${index + 1}`).speaker,
    );
    assert.deepEqual(speakers, companionNames);
});

test('characters take turns and never repeat a line until all of them are told', () => {
    let talk = startTalk('/learn/csharp-basic/cs-lesson-001');
    const total = companionNames.reduce((sum, name) => sum + crew[name].chatter.length, 0);
    const heard = new Set();
    const speakers = [];
    for (let index = 0; index < 36; index += 1) {
        heard.add(getCompanionLine(talk).text);
        speakers.push(talk.speaker);
        talk = continueTalk(talk, {type: 'next'});
    }
    assert.ok(total >= 36);
    assert.equal(heard.size, 36);
    assert.deepEqual(speakers.slice(0, 7), ['mira', 'mira', 'mira', 'ren', 'ren', 'ren', 'iona']);
});

test('the character on the screen reacts, and the same result does not repeat the line', () => {
    let talk = startTalk('/practice/cs-ex-005');
    for (const event of events) {
        talk = continueTalk(talk, {type: 'react', event});
        const first = getCompanionLine(talk);
        assert.ok(crew[talk.speaker].reactions[event].includes(first.text));
        talk = continueTalk(talk, {type: 'react', event});
        assert.notEqual(getCompanionLine(talk).text, first.text);
    }
    assert.equal(talk.speaker, startTalk('/practice/cs-ex-005').speaker);
    talk = continueTalk(talk, {type: 'next'});
    assert.ok(crew[talk.speaker].chatter.includes(getCompanionLine(talk)));
});

test('stories continue on the next page', () => {
    const storage = createStorage();
    const talk = startTalk('/practice/cs-ex-001', readTalkPositions(storage));
    saveTalkPositions(talk, storage);
    const nextVisit = startTalk('/practice/cs-ex-001', readTalkPositions(storage));
    assert.equal(nextVisit.speaker, talk.speaker);
    assert.notEqual(getCompanionLine(nextVisit).text, getCompanionLine(talk).text);
});

test('damaged or unavailable storage starts the stories from the beginning', () => {
    for (const value of ['{', 'null', '[]', '{"mira":-1,"ren":"2","fox":3}']) {
        assert.deepEqual(readTalkPositions(createStorage(value)), {});
    }
    const storage = {
        getItem() {
            throw new Error('Storage unavailable');
        },
        setItem() {
            throw new Error('Storage unavailable');
        },
    };
    assert.deepEqual(readTalkPositions(storage), {});
    assert.doesNotThrow(() => saveTalkPositions(startTalk('/playground'), storage));
});

test('a character accompanies only the study pages', () => {
    for (const path of ['/learn/csharp-basic/cs-lesson-001', '/practice/cs-ex-001', '/playground']) {
        assert.ok(hasCompanion(path), path);
    }
    for (const path of ['/', '/learn', '/learn/csharp-basic', '/practice', '/progress', '/settings']) {
        assert.ok(!hasCompanion(path), path);
    }
});

test('a lesson step changes the line only every third time', () => {
    const start = startTalk('/learn/csharp-basic/cs-lesson-001');
    let talk = continueTalk(continueTalk(start, {type: 'step'}), {type: 'step'});
    assert.equal(getCompanionLine(talk).text, getCompanionLine(start).text);
    talk = continueTalk(talk, {type: 'step'});
    assert.notEqual(getCompanionLine(talk).text, getCompanionLine(start).text);
});

test('the third failure in a row and the fix after failures are noticed', () => {
    let state = {failures: 0};
    const seen = [];
    for (const event of ['failed', 'broken', 'crashed', 'failed', 'passed', 'passed']) {
        state = followCheck(state.failures, event);
        seen.push(state.event);
    }
    assert.deepEqual(seen, ['failed', 'broken', 'struggle', 'failed', 'fixed', 'passed']);
});

test('a return is noticed once and only after a week away', () => {
    const day = 24 * 60 * 60 * 1000;
    const storage = createStorage();
    assert.ok(!takeReturn(day, storage));
    assert.ok(!takeReturn(3 * day, storage));
    assert.ok(takeReturn(11 * day, storage));
    assert.ok(!takeReturn(11 * day + 1, storage));
});
