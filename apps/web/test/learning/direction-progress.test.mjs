import assert from 'node:assert/strict';
import {test} from 'node:test';
import {generateAssets} from '../../../../tools/content/preview-manifest.ts';
import {assessCourse, directionStates} from '../../src/learning/catalog/direction-progress.ts';
import {planModuleCheck} from '../../src/learning/review/module-check.ts';

test('direction levels preserve existing credit and keep Advanced required at senior level', () => {
    const assets = generateAssets();
    const {tracks} = JSON.parse(assets.get('content/courses.json'));
    const course = JSON.parse(assets.get('content/courses/csharp-basic.json'));
    const progress = new Map([[course.id, assessCourse(course, new Map(), new Map(),
        new Set([`course-credit/self/${course.id}/${course.creditRevision}`]))]]);

    for (const [trackId, splitCourse, middleModules] of [
        ['backend-dotnet', 'aspnet-core', [12, 13, 14, 15, 18]],
        ['unity-developer', 'unity-core', [9, 11, 12]],
    ]) {
        const {courses} = tracks.find(({id}) => id === trackId);
        const advanced = courses.find(({courseId}) => courseId === 'csharp-advanced');
        assert.equal(advanced.level, 'senior');
        assert.equal(advanced.required, true);
        assert.deepEqual(courses.find(({courseId}) => courseId === splitCourse).moduleLevels.middle, middleModules);
        const states = directionStates(courses, progress);
        assert.equal(states.find(({node}) => node.courseId === course.id).credited, true);
        assert.deepEqual(states.find(({node}) => node.courseId === 'csharp-junior').blockers, []);
    }
});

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
