# Типы значений

Иона разбирает карточку поста. У названия и числа каналов разный смысл, даже если название состоит из цифр.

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
