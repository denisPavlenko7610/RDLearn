# Тест, который умеет ждать

Половина кода сайта отвечает не сразу: загрузка, сохранение, пауза. Если тест не подождёт, он закончится **раньше** проверки. И будет зелёным. Всегда.

## Архив Горизонта

Дельта заказала деталь и спросила: «Пришла?» Ответили: «Скоро». Дельта записала: «Пришла». Так в отчёте появился работающий лифт. На месте лифта стоял Марк и ждал. Он вежливый, он ждал до четверга.

## async и await

```javascript run
import { test, expect } from 'vitest';

const load = async id => {
    if (id < 1) throw new Error('нет такой детали');
    return { id, name: 'болт' };
};

test('загружает деталь', async () => {
    const part = await load(7);
    expect(part.name).toBe('болт');
});

test('отказывает на плохой номер', async () => {
    await expect(load(0)).rejects.toThrow('нет такой');
});
```

```text output
✓ загружает деталь
✓ отказывает на плохой номер
Тесты: прошло 2
```

- Функция теста **`async`**, перед вызовом **`await`**.
- Успех можно проверить и так: `await expect(load(7)).resolves.toEqual({ … })`.
- Отказ проверяет **`rejects`**. Стрелка здесь не нужна: обещание само хранит ошибку.

```bug ft-q-061
Тест зелёный, хотя функция возвращает не то.
---
test('загружает деталь', () => {
    load(7).then(part => { <-
        expect(part.name).toBe('гайка');
    });
});
> Обещание никто не дождался: тест закончился, а проверка пришла в пустую комнату. Верни обещание или напиши `await`.
```

```predict ft-q-062
В тесте забыли await. Что скажет Vitest?
---
import { test, expect } from 'vitest';
const load = async () => 5;
test('забыли подождать', async () => {
    expect(load()).resolves.toBe(5);
});
= ✗ забыли подождать
= Тесты: упало 1
> Пятая версия Vitest считает это ошибкой, даже если значение верное. Раньше такие тесты тихо зеленели.
```

## Отказ тоже нужно проверить

```quiz ft-q-063
Как убедиться, что функция правда отказала, а не прошла мимо?
- [ ] `try { await load(0); } catch { expect(true).toBe(true); }`
- [x] `await expect(load(0)).rejects.toThrow('нет такой')`
- [ ] `await load(0)` и посмотреть глазами
> В первом варианте `load` может ничего не бросить, и тест всё равно зелёный. `rejects` в этом случае покраснеет сам.
```

```compare javascript
await expect(load(0)).rejects.toThrow('нет');
=== typescript
await expect(load(0)).rejects.toThrow('нет');
> То же самое.
=== python
with pytest.raises(ValueError, match="нет"): await load(0)
> Для `async` нужен плагин, например `pytest-asyncio`.
=== csharp
await Assert.ThrowsAsync<ArgumentException>(() => Load(0));
> Проверяют тип ошибки. Метод теста возвращает `Task`.
=== java
assertThrows(ExecutionException.class, () -> load(0).get());
> `CompletableFuture` прячет настоящую ошибку внутрь, достают через `getCause()`.
=== kotlin
@Test fun fails() = runTest { assertFailsWith<IllegalArgumentException> { load(0) } }
> `runTest` ещё и пропускает `delay` мгновенно.
=== swift
await #expect(throws: PartError.missing) { try await load(0) }
> Проверяют конкретную ошибку.
=== rust
#[tokio::test] async fn fails() { assert!(load(0).await.is_err()); }
> Отказ это обычное значение `Err`.
=== go
if _, err := Load(0); err == nil { t.Fatal("ждали ошибку") }
> Ждать нечего: ошибка возвращается рядом с ответом.
=== php c cpp
EXPECT_THROW(load(0), std::invalid_argument);
> Чаще проверяют обычный, не асинхронный вызов. В PHPUnit это `expectException`.
```

```work
Подожди условие, а не время
`await sleep(500)` в тесте это лотерея: на твоём компьютере хватит, на сервере в пятницу нет. А если хватает, тесты стоят и ждут зря. Жди событие: обещание, вызов дублёра, появление текста. Для этого есть `vi.waitFor(() => expect(…))`: он пробует снова и снова, пока не выйдет время.
```

## Что запомнить

- Асинхронный тест: `async`, и `await` перед проверкой.
- Отказ проверяет `rejects`.
- Ждём условие, а не полсекунды.
