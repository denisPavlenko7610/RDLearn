import assert from 'node:assert/strict';
import test from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {StartRepository} from '../../src/infrastructure/progress/start-repository.ts';
import {saveSelfCredit} from '../../src/learning/catalog/direction-progress.ts';
import {assessIntroduction, orderCourses, readIntroductionStatus} from '../../src/learning/journey/introduction.ts';
import {findNextStep} from '../../src/learning/journey/next-step.ts';

const makeCourse = (id, prefix) => ({
    id,
    title: id,
    modules: [
        {
            id: prefix + '-module',
            title: 'Module',
            lessons: [
                {
                    id: prefix + '-1',
                    slug: prefix + '-1',
                    title: 'Lesson',
                    exercises: [{id: prefix + '-ex-1', revision: 1, title: 'Task', difficulty: 'easy'}],
                },
            ],
        },
    ],
});
const introduction = makeCourse('programming-intro', 'intro');
const csharp = makeCourse('csharp-basic', 'cs');
const empty = {lessons: [], exercises: [], drafts: []};
const solved = id => ({
    exerciseId: id, contentRevision: 1, completedRevision: 1, completedAt: 1, attempts: 1, completionSource: 'checked',
});
const assess = (progress, experience, credited = false) =>
    assessIntroduction(introduction, {...empty, ...progress}, experience, credited);

test('the answer on /start decides whether the introduction is needed', () => {
    assert.equal(assess({}, 'new'), 'open');
    assert.equal(assess({}, 'returning'), 'skipped');
    assert.equal(assess({}, 'other-language'), 'skipped');
});

test('without an answer only real work in another course counts', () => {
    assert.equal(assess({}), 'open');
    assert.equal(assess({lessons: [{lessonId: 'cs-1', lastOpenedAt: 1}]}), 'open');
    assert.equal(assess({lessons: [{lessonId: 'cs-1', lastOpenedAt: 1, completedAt: 1}]}), 'skipped');
    assert.equal(assess({exercises: [solved('cs-ex-1')]}), 'skipped');
    assert.equal(assess({exercises: [{exerciseId: 'intro-ex-1', contentRevision: 1, attempts: 2}]}), 'open');
});

test('a new answer keeps finished lessons and the credit given by hand', async () => {
    assert.equal(assess({exercises: [solved('intro-ex-1')]}, 'new'), 'done');
    const database = new ProgressDatabase('introduction-test');
    const start = new StartRepository(database);
    try {
        await start.save({experience: 'other-language'});
        assert.equal(await readIntroductionStatus(database, introduction), 'skipped');
        await start.save({experience: 'new'});
        assert.equal(await readIntroductionStatus(database, introduction), 'open');
        await saveSelfCredit(database, introduction.id, 1);
        assert.equal(await readIntroductionStatus(database, introduction), 'credited');
    } finally {
        await database.delete();
    }
});

test('home starts a newcomer with the introduction and leaves it when it is over', () => {
    const ids = (status, experience) => orderCourses([csharp, introduction], status, experience).map(({id}) => id);
    assert.deepEqual(ids('open', 'new'), ['programming-intro', 'csharp-basic']);
    assert.deepEqual(ids('open', undefined), ['csharp-basic', 'programming-intro']);
    assert.deepEqual(ids('skipped', 'returning'), ['csharp-basic', 'programming-intro']);
    assert.deepEqual(ids('done', 'new'), ['csharp-basic']);
    assert.deepEqual(ids('credited', 'new'), ['csharp-basic']);
});

test('the finished introduction leads to the choice of a course', () => {
    const progress = {...empty, lessons: [{lessonId: 'intro-1', lastOpenedAt: 1}], exercises: [solved('intro-ex-1')]};
    const step = findNextStep(introduction, progress);
    assert.equal(step.reason, 'introduction-complete');
    assert.equal(step.href, '/learn');
});
