# Типы значений

## Архив Горизонта

Иона разбирает карточку поста. У названия и числа каналов разный смысл, даже если название состоит из цифр.

## Текст и число

```lua run
print(type("2"))
print(type(2))
print(type(false))
print(type(nil))
```

```text output
string
number
boolean
nil
```

Тип описывает вид значения. Команда type возвращает название типа. string означает текст, number — число, boolean —
логическое значение true или false. nil обозначает отсутствие значения.

```quiz lua-q-903
Какой тип вернёт type("2")?
- [x] string
- [ ] number
- [ ] boolean
> Кавычки делают значение строкой, даже если внутри цифра.
```

```compare lua
print(type(7))
=== python
print(type(7).__name__)
> В Lua type сразу возвращает строку number. В Python у объекта типа есть имя int.
=== javascript typescript
console.log(typeof 7);
> Оба примера выводят number. В Lua type вызывается как функция.
=== java
System.out.println(((Object) 7).getClass().getSimpleName());
> Java упакует 7 в Integer. В Lua type объединяет целые и дробные числа под именем number.
=== csharp
Console.WriteLine(7.GetType().Name);
> C# покажет Int32. Lua вернёт общее для чисел имя number.
=== cpp
std::cout << std::is_same_v<decltype(7), int> << "\n";
> В C++17 проверка из <type_traits> выводит 1 для int. В Lua type сообщает категорию number.
=== c
puts(_Generic(7, int: "int", default: "other"));
> В C11 _Generic выбирает подпись по типу выражения. В Lua имя number уже задано функцией type.
=== php
echo gettype(7), PHP_EOL;
> PHP возвращает integer для целого числа. В Lua type выдаёт number и для дробных значений.
=== go
fmt.Printf("%T\n", 7)
> Формат %T здесь печатает int. В Lua type возвращает строку number.
=== kotlin
println(7::class.simpleName)
> Kotlin показывает имя Int. В Lua type для числа вернёт number.
=== swift
print(type(of: 7))
> В Swift тип литерала здесь Int. В Lua type возвращает название категории number.
=== rust
println!("{}", std::any::type_name_of_val(&7));
> Rust здесь выводит i32. Lua не показывает разрядность в результате type.
```

```work
nil встречается чаще всех
Опечатался в имени поля, и вместо ошибки получил `nil`. Он тихо путешествует по программе и ломает её в другом месте. Поэтому «attempt to index a nil value» это первая ошибка, которую учится читать каждый.
```
