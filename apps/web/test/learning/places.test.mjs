import assert from 'node:assert/strict';
import {globSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {test} from 'node:test';
import {drawings} from '../../src/components/companions/drawings.ts';
import {coursePlaces, directionPlaces, modulePlaces} from '../../src/learning/courses/places.ts';

const content = resolve(import.meta.dirname, '../../../../content');
const read = pattern =>
    globSync(pattern, {cwd: content}).map(file => JSON.parse(readFileSync(resolve(content, file), 'utf8')));
const courses = read('courses/**/course.json');

test('every module of a course has its own place', () => {
    for (const course of courses) {
        const places = course.modules.map(({id}) => modulePlaces[id]);
        course.modules.forEach(({id}, index) => assert.ok(places[index], `add ${id} to places.ts`));
        assert.equal(new Set(places).size, places.length, `${course.id} repeats a place`);
    }
});

test('every course and every direction has a place', () => {
    const planned = Object.keys(read('planned-courses.json')[0]);
    for (const id of [...courses.map(course => course.id), ...planned])
        assert.ok(coursePlaces[id], `add ${id} to places.ts`);
    for (const {id} of read('tracks/*.json')) assert.ok(directionPlaces[id], `add ${id} to places.ts`);
    const signs = Object.values(directionPlaces);
    assert.equal(new Set(signs).size, signs.length, 'two directions share a sign');
});

test('nothing stands on an unknown place', () => {
    for (const places of [modulePlaces, coursePlaces, directionPlaces]) {
        for (const [id, place] of Object.entries(places)) assert.ok(place in drawings, `${id}: ${place}`);
    }
});
