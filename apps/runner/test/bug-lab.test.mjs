// The laboratory of the testing course: every hidden bug must differ from its rule and must be possible to catch.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {bugLab} from '../../../packages/test-kit/bug-lab.ts';

const lab = await import(`data:text/javascript,${encodeURIComponent(`${bugLab}\nexport {labs, decks};`)}`);

const range = (from, to, step = 1) => Array.from({length: (to - from) / step + 1}, (_, i) => from + i * step);
const combine = (...lists) => lists.reduce((rows, list) => rows.flatMap(row => list.map(item => [...row, item])), [[]]);
const paths = (events, length) => range(0, length).flatMap(size => combine(...Array(size).fill(events)).map(path => [path]));
const names = ['', '  ', 'Мира', ' Мира', 'Алёна', "О'Нил", 'Анна-Мария', 'Kai', 'Р2', 'Мира🙂', 'а'.repeat(20), 'а'.repeat(21)];

const inputs = {
    сдача: combine(range(0, 700, 10), range(0, 700, 10)),
    билет: range(-2, 130).concat(300).map(age => [age]),
    'границы-билета': range(-2, 130).map(age => [age]),
    посылка: range(-1, 32, 0.25).map(weight => [weight]),
    'время-суток': range(-1, 25).map(hour => [hour]),
    библиотека: combine([true, false], [true, false], [true, false]),
    доставка: combine([500, 999, 1000, 2000], [true, false], [true, false]),
    заказ: paths(['оплатить', 'отменить', 'отправить', 'вручить', 'вернуть'], 4),
    дверь: paths(['открыть', 'закрыть', 'запереть', 'отпереть'], 3),
    имя: names.map(name => [name]),
    промокод: combine([100, 500], ['', 'ЧАЙ10', 'чай10', 'ЧАЙ10 ', 'ПОДАРОК', 'ВЧЕРА']),
    скидка: combine([0, 50, 500, 1000, 1001, 2000], [true, false]),
    лифт: combine(range(1, 9), range(0, 10), [70, 400, 401]),
};

function capture(action) {
    const {log} = console;
    const lines = [];
    console.log = line => lines.push(line);
    try {
        action();
    } finally {
        console.log = log;
    }
    return lines;
}

test('every broken copy can be caught', () => {
    for (const [name, {rule, broken, title}] of Object.entries(lab.labs)) {
        const cases = inputs[name.replace(/-2$/, '')].map(input => [...input, rule(...input)]);
        const lines = capture(() => assert.equal(lab.hunt(name, cases), Object.keys(broken).length, name));
        assert.deepEqual(lines, [title, `Все поломки найдены: ${Object.keys(broken).length} из ${Object.keys(broken).length}`]);
    }
});

test('a wrong expectation stops the hunt, a short list leaves bugs hidden', () => {
    assert.deepEqual(
        capture(() => lab.hunt('билет', [[7, 0]])),
        ['Билет на трамвай', '✗ 7: ты ждёшь 0, а по правилам 10', 'Сначала исправь ожидания'],
    );
    assert.equal(capture(() => lab.hunt('билет', [[30, 20]])).at(-1), 'Поймано 0 из 5, ещё прячутся 5');
    assert.throws(() => lab.hunt('билет', [5]), /список из 2 значений/);
});

test('pairs names the settings that never meet', () => {
    const settings = {браузер: ['Chrome', 'Safari'], язык: ['uk', 'en']};
    const lines = capture(() =>
        lab.pairs(settings, [
            ['Chrome', 'uk'],
            ['Safari', 'uk'],
            ['Safari', 'en'],
        ]),
    );
    assert.deepEqual(lines, ['не встретились: Chrome + en', 'Пар проверено 3 из 4']);
});

test('decks accept the right piles and name the wrong ones', () => {
    for (const [name, {cards}] of Object.entries(lab.decks)) {
        assert.match(capture(() => lab.sort(name, cards)).at(-1), /^Все карточки/);
        assert.match(capture(() => lab.sort(name, {})).at(-1), /^На месте 0 из/);
    }
});
