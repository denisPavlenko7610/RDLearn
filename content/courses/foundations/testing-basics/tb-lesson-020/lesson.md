# Когда звать робота

Автотест не устаёт и не скучает. Зато его надо написать, а потом чинить каждый раз, когда меняется программа. Окупится он или нет, можно **посчитать**.

## Архив Горизонта

Дельте поручили проверять, вкусный ли суп. Дельта измерила температуру, вес и солёность: ВСЁ В НОРМЕ. Суп был отвратительный. На следующий день Дельта проверила четыреста дверных замков за минуту. Каждый занялся своим делом, и на станции стало хорошо.

## Посчитать, окупится ли

```javascript run
const manual = 12; // минут вручную за один раз
const write = 180; // минут, чтобы написать тест
const care = 1; // минута ухода на каждый запуск

const runs = Math.ceil(write / (manual - care));
console.log('окупится после ' + runs + ' запусков');
console.log('при запуске каждый день: ' + runs + ' дней');
```

```text output
окупится после 17 запусков
при запуске каждый день: 17 дней
```

Проверка перед каждым выпуском окупается за месяц. Проверка раз в год не окупится никогда.

```quiz tb-q-201
Что автоматизировать первым?
- [x] Вход и оплату: важно, повторяется каждый день, меняется редко
- [ ] Новую страницу, которую дизайнер ещё рисует
- [ ] Понятность текста на кнопке
> Первым берут важное, частое и устоявшееся. Меняющееся будет ломать тест каждый день.
```

## Одна проверка, много данных

Любимая работа робота: одинаковые шаги с разными числами. Для этого почти везде есть **табличные тесты**. Все случаи из модуля про границы ложатся в них без изменений. В Vitest и Jest таблица выглядит так:

```javascript
test.each([[18, true], [17, false]])('возраст %i', (age, ok) => {
  expect(canEnter(age)).toBe(ok);
});
```

Новый случай это ещё одна пара в списке, а упавшая строка назовёт свой возраст.

```compare javascript
test.each([[18, true], [17, false]])('возраст %i', (age, ok) => expect(canEnter(age)).toBe(ok));
=== typescript
test.each<[number, boolean]>([[18, true], [17, false]])('возраст %i', (age, ok) => expect(canEnter(age)).toBe(ok));
> Типы строк таблицы проверит компилятор.
=== python
@pytest.mark.parametrize('age, ok', [(18, True), (17, False)])
def test_enter(age, ok): assert can_enter(age) is ok
> Каждая строка таблицы видна в отчёте отдельным тестом.
=== csharp
[Theory, InlineData(18, true), InlineData(17, false)]
public void Enter(int age, bool ok) => Assert.Equal(ok, Door.CanEnter(age));
> `[Fact]` это один случай, `[Theory]` это таблица.
=== java
@ParameterizedTest @CsvSource({"18, true", "17, false"})
void enter(int age, boolean ok) { assertEquals(ok, canEnter(age)); }
> JUnit сам превратит текст в числа и `boolean`.
=== kotlin
@ParameterizedTest @CsvSource("18, true", "17, false")
fun enter(age: Int, ok: Boolean) = assertEquals(ok, canEnter(age))
> Тот же JUnit. В Kotest таблицу задают через `withData`.
=== go
for _, c := range []struct{ age int; ok bool }{{18, true}, {17, false}} {
    if got := CanEnter(c.age); got != c.ok { t.Errorf("%d: %v", c.age, got) }
}
> Таблица и цикл это самый обычный вид теста в Go, отдельный инструмент не нужен.
=== rust
#[rstest] #[case(18, true)] #[case(17, false)]
fn enter(#[case] age: u32, #[case] ok: bool) { assert_eq!(can_enter(age), ok); }
> Это пакет `rstest`. Без него пишут цикл по массиву.
=== swift
@Test(arguments: [(18, true), (17, false)])
func enter(age: Int, ok: Bool) { #expect(canEnter(age) == ok) }
> Swift Testing запускает случаи параллельно.
=== php
#[TestWith([18, true])] #[TestWith([17, false])]
public function testEnter(int $age, bool $ok): void { $this->assertSame($ok, canEnter($age)); }
> Для длинных таблиц есть `#[DataProvider]`.
=== cpp
TEST_P(DoorTest, Enter) { auto [age, ok] = GetParam(); EXPECT_EQ(canEnter(age), ok); }
INSTANTIATE_TEST_SUITE_P(Ages, DoorTest, Values(std::pair{18, true}, std::pair{17, false}));
> GoogleTest: сам тест отдельно, таблица отдельно.
=== c
struct { int age; bool ok; } cases[] = {{18, true}, {17, false}};
for (size_t i = 0; i < 2; i++) assert(can_enter(cases[i].age) == cases[i].ok);
> Обычный массив структур и цикл.
```

## Тест, который врёт

Тест, который без причины то проходит, то падает, называют **мигающим** (flaky). Обычно он ждёт наугад («две секунды хватит») или зависит от соседей. Через неделю на него перестают смотреть, а вместе с ним и на честные падения.

```fill tb-q-202
Как дождаться ответа и не мигать?
---
await page.getByRole('button', { name: 'Заказать' }).click();
await [[expect(page.getByText('Заказ принят')).toBeVisible()|page.waitForTimeout(2000)|sleep(2)]];
> Ждём **событие**, а не время. Пришло за 100 мс, идём дальше; не пришло за 5 секунд, честно падаем.
```

```pairs tb-q-203
Кто справится лучше?
Двести сочетаний скидок = Робот: одно и то же много раз
Удобно ли пользоваться формой = Человек: удобство не измерить
Ответ сервера каждую ночь = Робот: ночью он не спит
Первый взгляд на новую функцию = Человек: ещё неясно, чего ждать
> Робот повторяет, человек замечает. Работу делят по этому признаку.
```

```work
Вакансия «автоматизатор»
В QA два похожих пути. Ручной тестировщик силён в проектировании случаев, исследовании и разговоре с командой. Автоматизатор (SDET, QA automation) вдобавок пишет код: Playwright или Selenium для страниц, запросы к API, запуск в CI. За второй путь платят больше, но без первого он производит быстрые тесты ни о чём. Поэтому начинают с того, что ты уже прошёл.
```

## Что запомнить

- Автоматизируй важное, частое и устоявшееся.
- Одинаковые шаги с разными данными это табличный тест.
- Мигающий тест чинят или удаляют в тот же день.
