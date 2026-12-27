import assert from 'node:assert/strict';
import {test} from 'node:test';
import {getModuleCompletion} from '../../src/practice/module-completion.ts';

const module = {
    id: 'awakening',
    title: 'Пробуждение',
    exercises: [],
    completion: {
        story: 'Терминал отвечает, батареи посчитаны',
        skills: ['вывод', 'переменные и типы', 'вычисления'],
    },
    nextModule: {kind: 'module', title: 'Управление станцией', href: '/learn/csharp-basic/cs-lesson-005'},
};
const awarded = {exercise: 10, lesson: 5, module: 50};

test('shows module completion only after a newly awarded successful check', () => {
    assert.deepEqual(getModuleCompletion(module, 'passed', awarded), module.completion);
    assert.equal(getModuleCompletion(module, 'passed', {...awarded, module: 0}), undefined);
    assert.equal(getModuleCompletion(module, 'failed-tests', awarded), undefined);
    assert.equal(getModuleCompletion({...module, completion: undefined}, 'passed', awarded), undefined);
});
