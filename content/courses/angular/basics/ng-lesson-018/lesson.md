# Проверки: Vitest и TestBed

Проверка отвечает на вопрос «всё ещё работает?» за секунду и без открывания страницы. Angular CLI создаёт её рядом с каждым компонентом, а запускает **Vitest**.

## Архив Горизонта

Марк проверяет сигнализацию: жмёт кнопку и слушает. Раньше узнавали по дыму. Дым честный, но поздний.

## Что такое проверка

```angular run
import {Component, computed, inject, Service, signal} from '@angular/core';

@Service()
export class Cart {
    readonly #prices = signal<number[]>([]);
    readonly total = computed(() => this.#prices().reduce((sum, price) => sum + price, 0));

    add(price: number) {
        this.#prices.update(list => [...list, price]);
    }
}

@Component({
    selector: 'app-root',
    template: `@for (line of report; track line) { <p>{{ line }}</p> }`,
})
export class App {
    readonly report: string[] = [];

    constructor() {
        const cart = inject(Cart);
        this.expect('пустая корзина', cart.total(), 0);
        cart.add(5);
        cart.add(7);
        this.expect('два товара', cart.total(), 12);
    }

    expect(name: string, actual: number, wanted: number) {
        this.report.push(actual === wanted ? `✅ ${name}` : `❌ ${name}: ждали ${wanted}, получили ${actual}`);
    }
}
```

Подготовить, сделать, сравнить: в любой проверке эти три шага. Испорти `reduce`, и увидишь красный крестик. Дальше то же самое на настоящих инструментах.

## Сервис: данные внутрь, ответ наружу

```ts
import {TestBed} from '@angular/core/testing';
import {expect, it} from 'vitest';
import {Cart} from './cart';

it('считает сумму', () => {
    const cart = TestBed.inject(Cart);
    cart.add({name: 'карта', price: 5});
    cart.add({name: 'компас', price: 7});
    expect(cart.total()).toBe(12);
});
```

**`TestBed`** создаёт маленькое приложение только для проверки. `inject` достаёт из него сервис вместе с зависимостями.

## Компонент: глазами человека

```ts
import {TestBed} from '@angular/core/testing';
import {expect, it} from 'vitest';
import {Counter} from './counter';

it('нажатие прибавляет единицу', async () => {
    const fixture = TestBed.createComponent(Counter);
    fixture.componentRef.setInput('start', 3);
    await fixture.whenStable();

    const page: HTMLElement = fixture.nativeElement;
    page.querySelector('button')!.click();
    await fixture.whenStable();

    expect(page.querySelector('p')!.textContent).toBe('4');
});
```

```order
Собери проверку компонента.
1. Создать компонент через TestBed
2. Передать входы
3. Дождаться, пока он нарисуется
4. Нажать, как нажал бы человек
5. Снова дождаться
6. Сравнить то, что видно на странице
> **`whenStable()`** ждёт, пока Angular закончит обновление. Забыл его — сравнил старый экран.
```

```quiz ng-q-181
Проверка сравнивает `component.count()`, а не текст на странице. Что она пропустит?
- [x] Опечатку в шаблоне: число верное, а человек его не видит
- [ ] Ничего
- [ ] Ошибку в методе класса
> Проверяй то, что видит человек. Тогда код внутри можно менять свободно.
```

## Подмена

Настоящие часы, сеть и случай делают проверку капризной. Их подменяют через `providers`, как в уроке про токены:

```ts
TestBed.configureTestingModule({
    providers: [{provide: Clock, useValue: {hour: () => 7}}],
});
expect(TestBed.inject(Greeter).hello()).toBe('Доброе утро');
```

```bug
Проверка зелёная утром и красная вечером. Какая строка виновата?
---
export class Greeter {
    hello() {
        const hour = new Date().getHours(); <-
        return hour < 12 ? 'Доброе утро' : 'Добрый день';
    }
}
> Время взято напрямую, подменить его нечем. Нужен сервис `Clock`, полученный через `inject`.
```

```pairs
Что подменить?
Текущее время = Сервис часов с постоянным ответом
Сеть = provideHttpClientTesting()
Маршруты = RouterTestingHarness
Чужой тяжёлый компонент = Заглушка с тем же селектором
> Всё остальное лучше оставить настоящим: чем меньше подмен, тем честнее проверка.
```

```compare angular
const fixture = TestBed.createComponent(Counter); await fixture.whenStable();
=== react
render(<Counter start={3} />); await user.click(screen.getByRole('button'));
> React Testing Library ищет элементы так, как их видит человек. Такая же есть и для Angular.
=== vue
const page = mount(Counter, {props: {start: 3}}); await page.get('button').trigger('click');
> Vue Test Utils возвращает обёртку, а ждать обновления помогает `await`.
```

```work
Что проверяют в первую очередь
Деньги, права доступа и правила, которые уже ломались. Для каждой пойманной ошибки сначала пишут проверку, которая падает, а потом чинят код. Для важных путей, вроде входа и оплаты, добавляют несколько проверок в настоящем браузере через Playwright: их мало, они медленнее, зато видят всё целиком.
```

## Что запомнить

- `TestBed` создаёт сервис или компонент для проверки.
- Сравнивай то, что видно на странице, после `whenStable()`.
- Время, сеть и случай подменяют через `providers`.
