import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseQuiz} from '../../src/learning/lessons/activities/quiz.ts';

test('parses the question, options and explanation', () => {
    assert.deepEqual(parseQuiz('Сколько будет\n`7 / 2`?\n- [x] 3\n- [ ] 3.5\n> Оба числа\n> целые.'), {
        question: 'Сколько будет `7 / 2`?',
        options: [
            {text: '3', correct: true},
            {text: '3.5', correct: false},
        ],
        explanation: 'Оба числа целые.',
    });
});

test('rejects quizzes without exactly one correct answer or an explanation', () => {
    assert.equal(parseQuiz('Вопрос?\n- [ ] 1\n- [ ] 2\n> Почему.'), null);
    assert.equal(parseQuiz('Вопрос?\n- [x] 1\n- [x] 2\n> Почему.'), null);
    assert.equal(parseQuiz('Вопрос?\n- [x] 1\n- [ ] 2'), null);
});
