import assert from 'node:assert/strict';
import test from 'node:test';
import {parseWork} from '../../src/learning/lessons/activities/work.ts';

test('a work note has a title, text, trade-offs and code', () => {
    const source = `Логи вместо печати
Сервер пишет сообщения
через \`logger\`.

Второй абзац.
+ видно время
- нужна настройка
--- csharp
logger.LogInformation("ok");
`;
    const note = {
        title: 'Логи вместо печати',
        text: ['Сервер пишет сообщения через `logger`.', 'Второй абзац.'],
        pros: ['видно время'],
        cons: ['нужна настройка'],
        code: {language: 'csharp', source: 'logger.LogInformation("ok");'},
    };
    assert.deepEqual(parseWork(source), note);
    assert.deepEqual(parseWork(source.replaceAll('\n', '\r\n')), note);
});

test('a work note without text, with empty code or too long is rejected', () => {
    assert.equal(parseWork('Только заголовок\n'), null);
    assert.equal(parseWork('Заголовок\nТекст\n--- csharp\n'), null);
    assert.equal(parseWork('Заголовок\n' + 'слово '.repeat(200)), null);
});
