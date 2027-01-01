import assert from 'node:assert/strict';
import {test} from 'node:test';
import {calculateCourseProgress} from '../../src/learning/courses/course-progress.ts';

const course = {
    id: 'csharp-basic',
    title: 'C# с нуля',
    description: 'Основы C#',
    availability: 'preview',
    schemaVersion: 1,
    modules: [
        {
            id: 'basics',
            title: 'Основы',
            lessons: [
                {
                    id: 'lesson-1',
                    slug: 'first-lesson',
                    title: 'Первый урок',
                    exercises: [
                        {
                            id: 'exercise-1',
                            title: 'Первое задание',
                            revision: 2,
                            language: 'csharp',
                            difficulty: 'easy',
                        },
                        {
                            id: 'exercise-2',
                            title: 'Второе задание',
                            revision: 1,
                            language: 'csharp',
                            difficulty: 'easy',
                        },
                    ],
                },
            ],
        },
    ],
};

test('course progress counts only completed exercises at the current content revision', () => {
    const progress = calculateCourseProgress(course, [
        {
            exerciseId: 'exercise-1',
            contentRevision: 2,
            completedRevision: 1,
            attempts: 2,
            solutionViewed: false,
            completedAt: 100,
        },
        {exerciseId: 'exercise-2', contentRevision: 1, attempts: 1, solutionViewed: false, completedAt: 200},
    ]);

    assert.deepEqual(
        {
            completedCount: progress.completedCount,
            totalCount: progress.totalCount,
            percentage: progress.percentage,
            completedExerciseIds: [...progress.completedExerciseIds],
            updatedExerciseIds: [...progress.updatedExerciseIds],
            updatedRequiredExerciseIds: [...progress.updatedRequiredExerciseIds],
        },
        {
            completedCount: 1,
            totalCount: 2,
            percentage: 50,
            completedExerciseIds: ['exercise-2'],
            updatedExerciseIds: ['exercise-1'],
            updatedRequiredExerciseIds: ['exercise-1'],
        },
    );
});

test('an empty course has no progress percentage', () => {
    const emptyCourse = {...course, modules: []};
    const progress = calculateCourseProgress(emptyCourse, []);

    assert.deepEqual(
        {
            completedCount: progress.completedCount,
            totalCount: progress.totalCount,
            percentage: progress.percentage,
        },
        {completedCount: 0, totalCount: 0, percentage: null},
    );
});

test('a program for a character does not change the percentage', () => {
    const [module] = course.modules;
    const [lesson] = module.lessons;
    const request = {...lesson.exercises[1], id: 'request-1', optional: true};
    const withRequest = {
        ...course,
        modules: [{...module, lessons: [{...lesson, exercises: [...lesson.exercises, request]}]}],
    };
    const solved = {exerciseId: 'request-1', contentRevision: 1, completedRevision: 1, completedAt: 1};
    const progress = calculateCourseProgress(withRequest, [solved]);
    assert.equal(progress.totalCount, 2);
    assert.equal(progress.completedCount, 0);
    assert.ok(progress.completedExerciseIds.has('request-1'));
});

test('an optional exercise revision does not explain a change to the required progress percentage', () => {
    const [module] = course.modules;
    const [lesson] = module.lessons;
    const optional = {...lesson.exercises[1], id: 'optional-1', revision: 2, optional: true};
    const withOptional = {
        ...course,
        modules: [{...module, lessons: [{...lesson, exercises: [...lesson.exercises, optional]}]}],
    };
    const progress = calculateCourseProgress(withOptional, [
        {
            exerciseId: 'optional-1',
            contentRevision: 2,
            completedRevision: 1,
            attempts: 1,
            solutionViewed: false,
            completedAt: 100,
        },
    ]);

    assert.ok(progress.updatedExerciseIds.has('optional-1'));
    assert.equal(progress.updatedRequiredExerciseIds.size, 0);
});
