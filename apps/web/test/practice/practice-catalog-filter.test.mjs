import assert from 'node:assert/strict';
import {test} from 'node:test';
import {filterPracticeExercises} from '../../src/practice/pages/practice-catalog-filter.ts';

const exercises = [
    {id: 'csharp-easy', title: 'C# easy', language: 'csharp', difficulty: 'easy', requestedBy: 'mira'},
    {id: 'python-medium', title: 'Python medium', language: 'python', difficulty: 'medium'},
    {id: 'csharp-hard', title: 'C# hard', language: 'csharp', difficulty: 'hard', requestedBy: 'ren'},
];

test('filters practice exercises by language and difficulty', () => {
    assert.deepEqual(
        filterPracticeExercises(exercises, 'csharp', 'all').map(item => item.id),
        ['csharp-easy', 'csharp-hard'],
    );
    assert.deepEqual(
        filterPracticeExercises(exercises, 'all', 'medium').map(item => item.id),
        ['python-medium'],
    );
    assert.deepEqual(
        filterPracticeExercises(exercises, 'csharp', 'hard').map(item => item.id),
        ['csharp-hard'],
    );
});

test('returns all exercises without filters and none when the filter has no matches', () => {
    assert.deepEqual(filterPracticeExercises(exercises, 'all', 'all'), exercises);
    assert.deepEqual(filterPracticeExercises(exercises, 'python', 'hard'), []);
});

test('filters for programs requested by companions and combines filters', () => {
    assert.deepEqual(
        filterPracticeExercises(exercises, 'all', 'all', true).map(item => item.id),
        ['csharp-easy', 'csharp-hard'],
    );
    assert.deepEqual(
        filterPracticeExercises(exercises, 'csharp', 'hard', true).map(item => item.id),
        ['csharp-hard'],
    );
    assert.deepEqual(filterPracticeExercises(exercises, 'python', 'all', true), []);
});
