import assert from 'node:assert/strict';
import {test} from 'node:test';
import {lessonExerciseState} from '../../src/learning/lessons/lesson-view.ts';
import {
    clearPlaygroundExample,
    playgroundExamplePath,
    readPlaygroundExample,
    savePlaygroundExample,
} from '../../src/learning/lessons/playground-example.ts';

class MemoryStorage {
    values = new Map();

    getItem(key) {
        return this.values.get(key) ?? null;
    }

    setItem(key, value) {
        this.values.set(key, value);
    }

    removeItem(key) {
        this.values.delete(key);
    }
}

test('lesson exercise state distinguishes revisions, attempts, and saved drafts', () => {
    const exercise = {revision: 3};
    const solved = {
        exerciseId: 'exercise-1',
        contentRevision: 3,
        completedRevision: 3,
        completedAt: 100,
        attempts: 1,
        solutionViewed: false,
    };

    assert.equal(lessonExerciseState(exercise, solved), 'solved');
    assert.equal(lessonExerciseState(exercise, {...solved, completedRevision: 2}), 'updated');
    assert.equal(lessonExerciseState(exercise, {...solved, completedAt: undefined, attempts: 1}), 'started');
    assert.equal(lessonExerciseState(exercise, undefined, true), 'started');
    assert.equal(lessonExerciseState(exercise, undefined), 'ahead');
});

test('lesson examples pass through session storage without putting source code in the URL', () => {
    const storage = new MemoryStorage();
    const source = 'Console.WriteLine("example-only");';
    const id = savePlaygroundExample(source, 'csharp', storage);

    assert.ok(id);
    assert.equal(playgroundExamplePath(id), `/playground?lessonExample=${encodeURIComponent(id)}`);
    assert.equal(playgroundExamplePath(id).includes(source), false);
    assert.deepEqual(readPlaygroundExample(id, storage), {source, language: 'csharp'});

    clearPlaygroundExample(id, storage);
    assert.equal(readPlaygroundExample(id, storage), undefined);
});