import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
    getStartOrder,
    isOrdered,
    looksLikeCode,
    normalizeOutput,
    parseBug,
    parseFill,
    parseOrder,
    parsePairs,
    parsePredict,
    parseTalk,
} from '../../src/learning/lessons/activities/light-steps.ts';

const predict = 'Что\nвыведет?\n---\nif (true)\n{\n    Console.WriteLine("A  <B>");\n}\n= A  <B>\n> Условие\n> верно.';
const order =
    'Собери программу.\n1. string name = "A7";\n2. Console.WriteLine(name);\n3.     Console.WriteLine(80);\n> Сначала переменная.';

test('parses a predict step and keeps the code as written', () => {
    assert.deepEqual(parsePredict(predict), {
        question: 'Что выведет?',
        code: 'if (true)\n{\n    Console.WriteLine("A  <B>");\n}',
        answer: 'A  <B>',
        explanation: 'Условие верно.',
    });
    assert.equal(parsePredict('В?\r\n---\r\nx\r\n= 1\r\n= 2\r\n> Почему.').answer, '1\n2');
});

test('spaces at line ends do not count in the predicted output', () => {
    assert.equal(normalizeOutput('1  \r\n  2 \n\n'), '1\n  2');
});

test('rejects a predict step with a missing or misplaced part', () => {
    for (const source of [
        predict.replace('---\n', ''),
        predict.replace('= A  <B>\n', ''),
        predict.replace('> Условие\n> верно.', ''),
        predict.replace('Что\nвыведет?\n', ''),
        `${predict}\nлишняя строка`,
        'В?\n---\n= 1\n> Почему.',
    ]) {
        assert.equal(parsePredict(source), null, source);
    }
});

test('parses an order step', () => {
    assert.deepEqual(parseOrder(order), {
        question: 'Собери программу.',
        lines: ['string name = "A7";', 'Console.WriteLine(name);', '    Console.WriteLine(80);'],
        explanation: 'Сначала переменная.',
    });
});

test('rejects an order step with wrong numbers, one line, equal lines or no explanation', () => {
    for (const source of [
        order.replace('2. ', '4. '),
        'В?\n1. a\n> Почему.',
        'В?\n1. a\n2. a\n> Почему.',
        'В?\n1. a\n2. b',
        '1. a\n2. b\n> Почему.',
        order.replace('2. ', 'просто текст\n2. '),
    ]) {
        assert.equal(parseOrder(source), null, source);
    }
});

test('the start order is stable, complete and never the correct one', () => {
    for (let count = 2; count <= 8; count++) {
        for (let variant = 0; variant < 20; variant++) {
            const lines = Array.from({length: count}, (_, index) => `line ${variant} ${index}`);
            const start = getStartOrder(lines);
            assert.deepEqual(getStartOrder(lines), start);
            assert.deepEqual(
                [...start].sort((a, b) => a - b),
                lines.map((_, index) => index),
            );
            assert.equal(isOrdered(lines, start), false, lines.join());
        }
    }
    assert.equal(isOrdered(['a', 'a', 'b'], getStartOrder(['a', 'a', 'b'])), false);
});

test('equal lines may stand in either place', () => {
    assert.equal(isOrdered(['{', '}', '}'], [0, 2, 1]), true);
});

const fill = 'Что вставить?\n---\nif (a  [[<|>|<=]] b)\n{\n\n    Console.WriteLine(a);\n}\n> Меньше.';
const bug = 'Где ошибка?\n---\nint[] a = { 1 };\n    Console.WriteLine(a[1]);   <-\n> Индекс с нуля.';

test('parses a fill step and keeps spaces and "<" in the code', () => {
    assert.deepEqual(parseFill(fill), {
        question: 'Что вставить?',
        before: 'if (a  ',
        after: ' b)\n{\n\n    Console.WriteLine(a);\n}',
        options: ['<', '>', '<='],
        explanation: 'Меньше.',
    });
    const indexed = parseFill('В?\n---\nvar x = [[a[0]|a[1]]];\n> Почему.');
    assert.deepEqual(indexed.options, ['a[0]', 'a[1]']);
    assert.equal(indexed.after, ';');
});

test('rejects a fill step without exactly one blank with different words', () => {
    for (const source of [
        fill.replace('---\n', ''),
        fill.replace('[[<|>|<=]]', '<'),
        fill.replace('[[<|>|<=]]', '[[<]]'),
        fill.replace('[[<|>|<=]]', '[[<|<]]'),
        fill.replace('[[<|>|<=]]', '[[<|]]'),
        fill.replace('a);', '[[a|b]]);'),
        fill.replace('> Меньше.', ''),
        fill.replace('Что вставить?\n', ''),
        `${fill}\nлишняя строка`,
    ]) {
        assert.equal(parseFill(source), null, source);
    }
});

test('parses a bug step and removes the mark', () => {
    assert.deepEqual(parseBug(bug), {
        question: 'Где ошибка?',
        lines: ['int[] a = { 1 };', '    Console.WriteLine(a[1]);'],
        bug: 1,
        explanation: 'Индекс с нуля.',
    });
});

test('rejects a bug step without exactly one marked line', () => {
    for (const source of [
        bug.replace('   <-', ''),
        bug.replace('{ 1 };', '{ 1 }; <-'),
        bug.replace('    Console.WriteLine(a[1]);   <-', '<-'),
        'В?\n---\nx(); <-\n> Почему.',
        bug.replace('> Индекс с нуля.', ''),
    ]) {
        assert.equal(parseBug(source), null, source);
    }
});

const pairs = 'Соедини.\nтекст = "A7"\nчисло = 80\nприсваивание = int a = 1;\n> Так.';
const talk = 'speaker: ren\nЭкран погас.\nЧто делаем?\n- Проверить код => Открываю.\n- Подождать => Жду.';

test('parses pairs and keeps "=" inside the example', () => {
    assert.deepEqual(parsePairs(pairs).pairs[2], {concept: 'присваивание', example: 'int a = 1;'});
    assert.equal(parsePairs(pairs).question, 'Соедини.');
});

test('rejects pairs with a wrong count, repeats or a missing part', () => {
    for (const source of [
        pairs.replace('число = 80\n', ''),
        pairs.replace('> Так.', 'a = 1\nb = 2\nc = 3\n> Так.'),
        pairs.replace('число = 80', 'число = "A7"'),
        pairs.replace('число = 80', 'текст = 80'),
        pairs.replace('> Так.', ''),
        pairs.replace('Соедини.\n', ''),
        `${pairs}\nлишняя строка`,
    ]) {
        assert.equal(parsePairs(source), null, source);
    }
});

test('parses a talk step', () => {
    assert.deepEqual(parseTalk(talk), {
        speaker: 'ren',
        line: 'Экран погас. Что делаем?',
        options: [
            {answer: 'Проверить код', reaction: 'Открываю.'},
            {answer: 'Подождать', reaction: 'Жду.'},
        ],
    });
});

test('rejects a talk step with an unknown speaker, no line or one answer', () => {
    for (const source of [
        talk.replace('ren', 'bob'),
        talk.replace('speaker: ren\n', ''),
        talk.replace('Экран погас.\nЧто делаем?\n', ''),
        talk.replace('\n- Подождать => Жду.', ''),
        talk.replace('Подождать => Жду.', 'Подождать'),
        talk.replace('Подождать', 'Проверить код'),
        `${talk}\nлишняя строка`,
    ]) {
        assert.equal(parseTalk(source), null, source);
    }
});

test('code and prose look different in pairs', () => {
    for (const code of ['HashSet', 'n.value++', "getByText('Имя')", '<b>Стоп</b>', 'a + b'])
        assert.ok(looksLikeCode(code), code);
    for (const prose of ['Число, а не текст', 'React Compiler', 'O(n), сдвигается хвост', 'Вызов `stop` при нажатии'])
        assert.ok(!looksLikeCode(prose), prose);
});
