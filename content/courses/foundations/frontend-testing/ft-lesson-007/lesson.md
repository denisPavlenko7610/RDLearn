# Перевести часы

Поиск ждёт полсекунды, пока ты допечатаешь. Сообщение исчезает через пять секунд. Скидка кончается в полночь. Ждать в тесте всё это нельзя, поэтому часы **подменяют**.

## Архив Горизонта

Рен проверял, что сирена молчит ночью. Для этого не спал ночь. Потом проверил ещё раз. И ещё. На четвёртую ночь сирена молчала, а Рен нет: он храпел громче сирены. Теперь часы переводят.

## Стрелки в твоих руках

```javascript run
import { test, expect, vi, beforeEach, afterEach } from 'vitest';

function remind(text, show) {
    setTimeout(() => show(text), 60_000);
}

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

test('напоминает через минуту', () => {
    const show = vi.fn();
    remind('чай', show);

    vi.advanceTimersByTime(59_999);
    expect(show).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(show).toHaveBeenCalledWith('чай');
});
```

```text output
✓ напоминает через минуту
Тесты: прошло 1
```

- **`beforeEach`** выполняется перед каждым тестом, **`afterEach`** после.
- **`advanceTimersByTime(мс)`** двигает стрелки, и таймеры срабатывают сразу.

Проверили обе стороны: чуть раньше тихо, ровно вовремя звонок.

```quiz ft-q-071
Зачем вообще проверять 59 999 миллисекунд?
- [ ] Для красоты
- [x] Иначе тест пропустит функцию, которая звонит сразу
- [ ] Vitest этого требует
> «Через минуту вызвали» верно и для той, что позвонила немедленно. Граница снова решает.
```

## Дождаться, пока замолчат

**Debounce**: действие ждёт паузы. Каждая новая буква заводит часы заново.

```javascript run
import { test, expect, vi } from 'vitest';

function debounce(action, delay) {
    let timer;
    return value => {
        clearTimeout(timer);
        timer = setTimeout(() => action(value), delay);
    };
}

test('ищет один раз, после паузы', () => {
    vi.useFakeTimers();
    const search = vi.fn();
    const type = debounce(search, 300);
    type('ч');
    vi.advanceTimersByTime(200);
    type('ча');
    vi.advanceTimersByTime(200);
    type('чай');
    vi.advanceTimersByTime(300);
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith('чай');
    vi.useRealTimers();
});
```

```text output
✓ ищет один раз, после паузы
Тесты: прошло 1
```

```bug ft-q-072
Этот тест проходит, а следующие зависают.
---
test('напоминает через минуту', () => {
    vi.useFakeTimers(); <-
    remind('чай', show);
    vi.advanceTimersByTime(60_000);
    expect(show).toHaveBeenCalled();
});
> Поддельные часы не вернули, и другие тесты ждут таймеров, которые сами не идут. Возвращай их в `afterEach`: он сработает, даже если тест упал.
```

```pairs ft-q-073
Команда и что сделает
useFakeTimers = остановить настоящие часы
advanceTimersByTime(500) = прошло полсекунды
runAllTimers = сработают все заведённые таймеры
setSystemTime(new Date('2027-01-01')) = сегодня Новый год
> У последней есть обещания внутри? Бери `advanceTimersByTimeAsync`: между таймерами он пропускает вперёд `await`.
```

```work
Время лучше попросить
Функция, которая сама зовёт `new Date()`, каждый день отвечает по-разному. Дай ей время параметром: `isOpen(now = new Date())`. В программе ничего не изменится, а тест просто передаст нужный час. Поддельные часы оставь для таймеров. И проверь февраль, переход на летнее время и полночь: там живёт половина ошибок с датами.
```

## Что запомнить

- Часы подменяют, а не ждут.
- Проверь «чуть раньше» и «ровно вовремя».
- Вернул часы в `afterEach`.
