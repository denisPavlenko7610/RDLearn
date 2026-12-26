import assert from 'node:assert/strict';
import test from 'node:test';
import {findSkills} from '../../src/learning/progress/skills.ts';

const course = {
    id: 'csharp-basic',
    modules: [
        {
            lessons: [
                {id: 'l1', slug: 'l1', title: 'Первый', canDo: 'Вывести сообщение'},
                {id: 'l2', slug: 'l2', title: 'Второй', canDo: 'Сохранить значение'},
                {id: 'l3', slug: 'l3', title: 'Без навыка'},
            ],
        },
    ],
};

test('shows skills of completed lessons only, in course order', () => {
    const skills = findSkills(
        [course],
        [{lessonId: 'l3', completedAt: 3}, {lessonId: 'l2'}, {lessonId: 'l1', completedAt: 2}],
    );
    assert.deepEqual(skills, [
        {lessonId: 'l1', text: 'Вывести сообщение', lessonTitle: 'Первый', href: '/learn/csharp-basic/l1'},
    ]);
});
