import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {findNextStep} from '../../src/learning/journey/next-step.ts';
import {
    answerReview,
    findDueQuestions,
    hasJustArrived,
    loadDueQuestions,
    saveReviewAnswer,
} from '../../src/learning/review/review.ts';
import {readReviewQuestions} from '../../src/learning/review/review-questions.ts';

// The clocks change here on 29 March and 25 October 2026.
process.env.TZ = 'Europe/Berlin';

const at = (month, day, hour = 12, minute = 0) => new Date(2026, month - 1, day, hour, minute).getTime();
const lesson = (number, questionIds) => ({
    id: 'l' + number,
    slug: 'lesson-' + number,
    title: 'Урок ' + number,
    exercises: [],
    questionIds,
});
const course = {
    id: 'csharp-basic',
    title: 'C# с нуля',
    modules: [
        {id: 'm1', title: 'Модуль 1', lessons: [lesson(1, ['cs-q-001']), lesson(2, ['cs-q-002', 'cs-q-003'])]},
        {id: 'm2', title: 'Модуль 2', lessons: [lesson(3, ['cs-q-004', 'cs-q-005', 'cs-q-006', 'cs-q-007'])]},
    ],
};
const completed = (number, completedAt) => ({
    lessonId: 'l' + number,
    contentRevision: 1,
    lastOpenedAt: completedAt,
    completedAt,
});
const review = (questionId, step, reviewedAt) => ({questionId, step, reviewedAt});
const dueIds = (lessons, reviews, now) => findDueQuestions(course, lessons, reviews, now).map(({id}) => id);

test('the test time zone really changes its clocks', () => {
    assert.equal(at(3, 30) - at(3, 29, 0), 35 * 3_600_000);
});

test('a question of a completed lesson waits for the next calendar day', () => {
    const lessons = [completed(1, at(5, 10, 23, 50))];
    assert.deepEqual(dueIds(lessons, [], at(5, 10, 23, 59)), []);
    assert.deepEqual(dueIds(lessons, [], at(5, 11, 0, 0)), ['cs-q-001']);
    assert.deepEqual(dueIds([{...lessons[0], completedAt: undefined}], [], at(6, 1)), []);
});

test('right answers come back after 3 and 7 days, then never; a mistake returns tomorrow', () => {
    const lessons = [completed(1, at(5, 1))];
    let record = answerReview(undefined, 'cs-q-001', true, at(5, 2));
    assert.deepEqual(dueIds(lessons, [record], at(5, 4, 23, 59)), []);
    assert.deepEqual(dueIds(lessons, [record], at(5, 5, 0, 0)), ['cs-q-001']);

    record = answerReview(record, 'cs-q-001', true, at(5, 5));
    assert.deepEqual(dueIds(lessons, [record], at(5, 11, 23, 59)), []);
    assert.deepEqual(dueIds(lessons, [record], at(5, 12, 0, 0)), ['cs-q-001']);

    const forgotten = answerReview(record, 'cs-q-001', false, at(5, 12));
    assert.deepEqual(dueIds(lessons, [forgotten], at(5, 12, 23)), []);
    assert.deepEqual(dueIds(lessons, [forgotten], at(5, 13, 0, 0)), ['cs-q-001']);

    const remembered = answerReview(record, 'cs-q-001', true, at(5, 12));
    assert.deepEqual(dueIds(lessons, [remembered], at(12, 31)), []);
});

test('the change to summer or winter time does not move a review', () => {
    for (const [month, day] of [
        [3, 28],
        [10, 24],
    ]) {
        const lessons = [completed(1, at(month, day, 23, 30))];
        assert.deepEqual(dueIds(lessons, [], at(month, day, 23, 59)), []);
        assert.deepEqual(dueIds(lessons, [], at(month, day + 1, 0, 0)), ['cs-q-001']);
        const record = review('cs-q-001', 1, at(month, day, 23, 30));
        assert.deepEqual(dueIds(lessons, [record], at(month, day + 2, 23, 59)), []);
        assert.deepEqual(dueIds(lessons, [record], at(month, day + 3, 0, 0)), ['cs-q-001']);
    }
});

test('a date left by a wrong clock does not block the question for years', () => {
    const future = new Date(2030, 0, 1).getTime();
    assert.deepEqual(dueIds([completed(1, future)], [], at(5, 2)), ['cs-q-001']);
    const lessons = [completed(1, at(5, 1))];
    assert.deepEqual(dueIds(lessons, [review('cs-q-001', 2, future)], at(5, 2)), ['cs-q-001']);
    // A flight to the west may put the last answer on tomorrow's date; that is not an error.
    assert.deepEqual(dueIds(lessons, [review('cs-q-001', 1, at(5, 3, 1))], at(5, 2)), []);
});

test('a day brings at most five questions, the longest waiting first, however many have gathered', () => {
    const lessons = [completed(1, at(5, 3)), completed(2, at(5, 2)), completed(3, at(5, 1))];
    const now = at(8, 1);
    const first = dueIds(lessons, [], now);
    assert.deepEqual(first, ['cs-q-004', 'cs-q-005', 'cs-q-006', 'cs-q-007', 'cs-q-002']);

    const answered = first.map(id => answerReview(undefined, id, true, now));
    assert.deepEqual(dueIds(lessons, answered.slice(0, 3), now), ['cs-q-007', 'cs-q-002']);
    assert.deepEqual(dueIds(lessons, answered, now), []);
    assert.deepEqual(dueIds(lessons, answered, at(8, 2)), ['cs-q-003', 'cs-q-001']);
});

test('a removed question is ignored and does not take the place of others', () => {
    const lessons = [completed(1, at(5, 1)), {...completed(1, at(5, 1)), lessonId: 'removed-lesson'}];
    const reviews = [review('cs-q-900', 0, at(5, 1))];
    assert.deepEqual(dueIds(lessons, reviews, at(5, 2)), ['cs-q-001']);
    const withoutQuestions = {...course, modules: [{id: 'm', title: 'M', lessons: [lesson(1, undefined)]}]};
    assert.deepEqual(findDueQuestions(withoutQuestions, lessons, reviews, at(5, 2)), []);
});

test('a skipped question stays as it was; an early or repeated answer changes nothing', async t => {
    const database = new ProgressDatabase(`review-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    await database.lessonProgress.add(completed(1, at(5, 1)));

    assert.deepEqual(await loadDueQuestions(database, course, at(5, 2)), [{id: 'cs-q-001', lessonSlug: 'lesson-1'}]);
    assert.equal(await database.questionReviews.count(), 0);

    await saveReviewAnswer(database, 'cs-q-001', true, at(5, 2));
    await saveReviewAnswer(database, 'cs-q-001', true, at(5, 2, 13));
    await saveReviewAnswer(database, 'cs-q-001', false, at(5, 3));
    assert.deepEqual(await database.questionReviews.toArray(), [review('cs-q-001', 1, at(5, 2))]);
});

test('a version 2 database keeps its records and gets the questions of old lessons', async t => {
    const name = `review-upgrade-${crypto.randomUUID()}`;
    const legacy = new Dexie(name);
    const current = new ProgressDatabase(name);
    t.after(async () => {
        legacy.close();
        await current.delete();
    });
    const stores = {
        lessonProgress: 'lessonId, lastOpenedAt',
        exerciseProgress: 'exerciseId, completedAt',
        drafts: 'exerciseId, updatedAt',
        bookmarks: '[targetType+targetId], createdAt',
        settings: 'key',
        achievementEvents: '[type+objectId], occurredAt',
        metadata: 'key',
    };
    legacy.version(1).stores(stores);
    legacy.version(2).stores({exerciseAttempts: 'requestId, exerciseId'});
    const records = {
        lessonProgress: completed(1, at(5, 1)),
        exerciseProgress: {exerciseId: 'e1', contentRevision: 1, attempts: 2, solutionViewed: true},
        exerciseAttempts: {requestId: 'r1', exerciseId: 'e1', contentRevision: 1, recordedAt: 5, status: 'timeout'},
        drafts: {exerciseId: 'e1', contentRevision: 1, source: 'int a;', updatedAt: 6},
        bookmarks: {targetType: 'lesson', targetId: 'l1', createdAt: 7},
        settings: {key: 'start', value: {done: true}},
        achievementEvents: {type: 'lesson-completed', objectId: 'l1', occurredAt: 8, xp: 5},
        metadata: {key: 'cloud-sync', value: {uid: 'alice', bookmarks: []}},
    };
    for (const [store, record] of Object.entries(records)) await legacy.table(store).add(record);
    legacy.close();

    for (const [store, record] of Object.entries(records)) {
        assert.deepEqual(await current.table(store).toArray(), [record], store);
    }
    assert.equal(current.verno, 4);
    assert.equal((await loadDueQuestions(current, course, at(5, 2))).length, 1);
});

test('a review is offered on arrival, before a new lesson, but never instead of started work', () => {
    const exercise = {id: 'e1', title: 'Задание', revision: 1, language: 'csharp', difficulty: 'easy'};
    const withExercise = {
        ...course,
        modules: [{id: 'm1', title: 'M', lessons: [{...lesson(1), exercises: [exercise]}, lesson(2)]}],
    };
    const solved = {exerciseId: 'e1', contentRevision: 1, attempts: 1, solutionViewed: false, completedAt: at(5, 1)};
    const done = {lessons: [completed(1, at(5, 1))], exercises: [solved], drafts: []};
    assert.equal(findNextStep(withExercise, done, true)?.href, '/review');
    assert.equal(findNextStep(withExercise, done)?.reason, 'next-lesson');
    assert.equal(findNextStep(withExercise, {...done, exercises: []}, true)?.reason, 'next-exercise');

    assert.equal(hasJustArrived(done, at(5, 1, 12, 20)), false);
    assert.equal(hasJustArrived(done, at(5, 2)), true);
    const draft = {exerciseId: 'e1', updatedAt: at(5, 2, 11, 50)};
    assert.equal(hasJustArrived({...done, drafts: [draft]}, at(5, 2)), false);
});

test('reads quiz, predict and fill blocks with an ID and leaves the others in the lesson', () => {
    const markdown = [
        '```quiz cs-q-001\nСколько?\n- [ ] 1\n- [x] 2\n> Два.\n```',
        '```predict cs-q-002\nЧто выведет?\n---\nConsole.WriteLine(1);\n= 1\n> Один.\n```',
        '```fill cs-q-003\nЧто вставить?\n---\nint a = [[1|"1"]];\n> Число.\n```',
        '```quiz\nБез ID?\n- [ ] 1\n- [x] 2\n> Два.\n```',
        '```quiz cs-q-004\nСломанный вопрос\n```',
        '```order\nСобери.\n1. a();\n2. b();\n> Так.\n```',
    ].join('\n\n');
    for (const text of [markdown, markdown.replaceAll('\n', '\r\n')]) {
        assert.deepEqual(
            readReviewQuestions(text).map(({id, kind}) => [id, kind]),
            [
                ['cs-q-001', 'quiz'],
                ['cs-q-002', 'predict'],
                ['cs-q-003', 'fill'],
            ],
        );
    }
});
