import assert from 'node:assert/strict';
import {test} from 'node:test';
import {generateAssets} from '../../../../tools/content/preview-manifest.ts';
import {assessCourse} from '../../src/learning/catalog/direction-progress.ts';
import {planModuleCheck} from '../../src/learning/review/module-check.ts';

test('early credit needs current module checks and automatically checked exercises', () => {
    const course = JSON.parse(generateAssets().get('content/courses/csharp-basic.json'));
    const checks = new Map();
    const exercises = new Map();
    for (const module of course.modules) {
        const {exercise} = planModuleCheck(module);
        checks.set(module.id, {
            passed: true,
            assessmentRevision: course.assessmentRevision,
            creditRevision: course.creditRevision,
            exerciseId: exercise.id,
            exerciseRevision: exercise.revision,
        });
        exercises.set(exercise.id, {
            completedAt: 1,
            completedRevision: exercise.revision,
            completionSource: 'checked',
        });
    }
    const self = new Set(['course-credit/self/csharp-basic/1']);
    assert.equal(assessCourse(course, exercises, checks, self).credit, 'assessment');
    const [id, exercise] = exercises.entries().next().value;
    exercises.set(id, {...exercise, completionSource: 'manual'});
    assert.equal(assessCourse(course, exercises, checks, self).credit, 'self');
    exercises.set(id, exercise);
    assert.equal(assessCourse({...course, creditRevision: 2}, exercises, checks, self).credit, undefined);
    assert.equal(assessCourse({...course, assessmentRevision: 2}, exercises, checks, self).credit, 'self');
});
