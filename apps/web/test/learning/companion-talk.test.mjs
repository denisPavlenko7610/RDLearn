import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {
    companionNames,
    continueTalk,
    followCheck,
    takeReturn,
    hasCompanion,
    readTalkPositions,
    saveTalkPositions,
    startTalk,
} from '../../src/learning/story/companion-talk.ts';
import {isCourseGuide} from '../../src/learning/story/course-guide.ts';
import {crewLines as crew, getCompanionLine} from '../../src/learning/story/companion-lines.ts';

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
            const file = new URL(`../../src/assets/characters/${name}/${name}-${mood}.${name === 'delta' ? 'svg' : 'webp'}`, import.meta.url);
            assert.ok(existsSync(file), `${name}-${mood}`);
        }
    }
});

test('every character has own stories and reactions to every result', () => {
    const texts = [];
    for (const name of companionNames) {
        const {chatter, reactions} = crew[name];
        const stories = ['mira', 'ren', 'iona', 'sam', 'kai', 'aravind'].includes(name) ? 20 : 10;
        assert.ok(chatter.length >= stories, name);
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
    const earlyCompanions = companionNames.filter(name => name !== 'delta' && !isCourseGuide(name));
    const speakers = earlyCompanions.map(
        (_, index) => startTalk(`/learn/csharp-basic/cs-lesson-00${index + 1}`).speaker,
    );
    assert.deepEqual(speakers, earlyCompanions);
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

test('authored lesson stories play in order, then return to chatter', () => {
    const storyLines = [
        {speaker: 'aravind', text: 'Первая история этой темы.'},
        {speaker: 'mira', text: 'Вторая история этой темы.'},
    ];
    const initial = startTalk('/learn/csharp-basic/cs-lesson-001');
    const talk = continueTalk(initial, {type: 'lesson', lessonId: 'cs-lesson-001', storyLines});

    assert.equal(talk.speaker, 'aravind');
    assert.equal(getCompanionLine(talk).text, storyLines[0].text);

    const second = continueTalk(talk, {type: 'next'});
    assert.equal(second.speaker, 'mira');
    assert.equal(getCompanionLine(second).text, storyLines[1].text);

    const ordinary = continueTalk(second, {type: 'next'});
    assert.equal(getCompanionLine(ordinary).text, crew.mira.chatter[0].text);
});

test('a lesson without authored story lines keeps its lesson-number character', () => {
    const initial = startTalk('/learn/csharp-basic/cs-lesson-002');
    const legacy = continueTalk(initial, {type: 'lesson', lessonId: 'cs-lesson-002'});

    assert.equal(initial.speaker, 'ren');
    assert.equal(legacy.speaker, 'ren');
    assert.equal(getCompanionLine(legacy).text, getCompanionLine(initial).text);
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

test('a lesson step changes the line only every tenth time', () => {
    const start = startTalk('/learn/csharp-basic/cs-lesson-001');
    let talk = start;
    for (let step = 1; step < 10; step += 1) talk = continueTalk(talk, {type: 'step'});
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

test('a successful run without a check does not change the failure streak', () => {
    assert.deepEqual(followCheck(2, 'ran'), {failures: 2, event: 'ran'});
});

test('a return is noticed once and only after a week away', () => {
    const day = 24 * 60 * 60 * 1000;
    const storage = createStorage();
    assert.ok(!takeReturn(day, storage));
    assert.ok(!takeReturn(3 * day, storage));
    assert.ok(takeReturn(11 * day, storage));
    assert.ok(!takeReturn(11 * day + 1, storage));
});

test('Delta can join only on lessons after methods and their exercises', () => {
    let talk = startTalk('/learn/csharp-basic/cs-lesson-007', {delta: 12});
    const walk = (state) => {
        const names = new Set();
        for (let i = 0; i < 42; i++) {
            names.add(state.speaker);
            state = continueTalk(state, {type: 'next'});
        }
        return names;
    };
    for (const lessonId of ['cs-lesson-001', 'cs-lesson-010', 'cs-lesson-011', 'py-lesson-012', undefined]) {
        talk = continueTalk(talk, {type: 'lesson', lessonId});
        assert.ok(!walk(talk).has('delta'), lessonId);
    }
    talk = continueTalk(talk, {type: 'lesson', lessonId: 'cs-lesson-012'});
    assert.ok(walk(talk).has('delta'));
    talk = continueTalk(talk, {type: 'lesson', lessonId: 'cs-lesson-010'});
    assert.ok(!walk(talk).has('delta'));
});

test('Delta uses a single shell and eight distinct screens and speaks in short uppercase lines', () => {
    const portraits = moods.map(mood => readFileSync(
        new URL(`../../src/assets/characters/delta/delta-${mood}.svg`, import.meta.url), 'utf8',
    ));
    assert.equal(new Set(portraits).size, moods.length);
    assert.equal(new Set(portraits.map(svg => svg.replace(/<path data-screen[^>]+>/, ''))).size, 1);
    const {chatter, reactions} = crew.delta;
    for (const line of [...chatter.map(({text}) => text), ...Object.values(reactions).flat()]) {
        assert.equal(line, line.toUpperCase());
        assert.ok(line.split(/\s+/).length >= 3 && line.split(/\s+/).length <= 8, line);
    }
});

test('the assigned guide stays on their course through every step and reaction', () => {
    for (const [courseId, guide] of [['python-basics', 'vera'], ['ai-agents', 'mark']]) {
        let talk = continueTalk(startTalk('/practice/example'), {type: 'lesson', courseId});
        for (let i = 0; i < 36; i++) {
            talk = continueTalk(talk, {type: 'step'});
            assert.equal(talk.speaker, guide);
        }
        for (const event of events) {
            talk = continueTalk(talk, {type: 'react', event});
            assert.ok(crew[guide].reactions[event].includes(getCompanionLine(talk).text));
        }
        talk = continueTalk(talk, {type: 'lesson', courseId: 'csharp-basic', lessonId: 'cs-lesson-001'});
        assert.notEqual(talk.speaker, guide);
    }
});

test('outside the study pages the same line stays for half an hour', context => {
    context.mock.timers.enable({apis: ['Date'], now: 1_800_000_000_000});
    const values = new Map();
    globalThis.window = {
        localStorage: {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)},
    };
    context.after(() => delete globalThis.window);
    const open = path => {
        const talk = startTalk(path, readTalkPositions());
        const line = getCompanionLine(talk).text;
        saveTalkPositions(talk);
        return line;
    };
    const first = open('/');
    assert.equal(open('/learn'), first);
    assert.equal(open('/directions/unity-developer'), first);
    context.mock.timers.tick(31 * 60 * 1000);
    assert.notEqual(open('/'), first);
});
