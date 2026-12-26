import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {findReturnVisit, getLessonRecall} from '../../src/learning/journey/return-visit.ts';

const day = 24 * 60 * 60 * 1000;
const now = 100 * day;
const course = {
    id: 'c',
    modules: [
        {
            id: 'm',
            title: 'M',
            lessons: [1, 2].map(n => ({id: 'l' + n, slug: 's' + n, title: 'Урок ' + n, exercises: []})),
        },
    ],
};
const seen = daysAgo => ({
    lessons: [{lessonId: 'l2', contentRevision: 1, lastOpenedAt: now - daysAgo * day}],
    exercises: [],
    drafts: [],
});

test('a pause of 7 days brings the last lesson back, 6 days do not', () => {
    assert.equal(findReturnVisit([course], seen(6), [], now), null);
    assert.deepEqual(findReturnVisit([course], seen(7), [], now), {
        courseId: 'c',
        slug: 's2',
        title: 'Урок 2',
        href: '/learn/c/s2',
    });
});

test('a recent check counts as a visit and a newcomer is not welcomed back', () => {
    assert.equal(findReturnVisit([course], seen(30), [{recordedAt: now - day}], now), null);
    assert.equal(findReturnVisit([course], {lessons: [], exercises: [], drafts: []}, [], now), null);
});

test('every lesson of the course gives a skill to remember', () => {
    for (let number = 1; number <= 20; number++) {
        const id = 'cs-lesson-' + String(number).padStart(3, '0');
        const file = new URL(`../../../../content/courses/csharp/basic/${id}/lesson.md`, import.meta.url);
        const {skill, quiz} = getLessonRecall(readFileSync(file, 'utf8'));
        assert.ok(skill, id);
        if (number <= 10) assert.ok(quiz, id);
    }
});
