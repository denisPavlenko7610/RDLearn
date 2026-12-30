# Замыкания с состоянием

Соберём объект из функций, которые делят переменные.

## Архив Горизонта

Счётчику турели добавили «сброс», и теперь обнулял кто угодно.

```lua run
local function turret()
    local ammo = 3
    return {
        fire = function()
            if ammo == 0 then return "пусто" end
            ammo = ammo - 1
            return "выстрел"
        end,
        left = function() return ammo end,
    }
end

local t = turret()
print(t.fire(), t.left())
```

```text output
выстрел	2
```

Объект из замыканий: поля-функции работают с локальной `ammo`, а доступа снаружи нет. Чем меньше функций наружу, тем труднее сломать состояние.

```quiz lua-q-114
Можно ли изменить ammo напрямую, например t.ammo = 100?
- [x] Нет, это будет другое поле, локальная ammo не изменится
- [ ] Да
- [ ] Только из fire
> Поле таблицы и локальная переменная разные.
```

## Два объекта

```lua run
local function counter()
    local n = 0
    return {add = function() n = n + 1; return n end}
end

local a, b = counter(), counter()
a.add(); a.add()
print(a.add(), b.add())
```

```text output
3	1
```

У каждого объекта своё состояние.

```quiz lua-q-115
Что напечатает b.add() после двух a.add()?
- [x] 1
- [ ] 3
- [ ] 0
> b независим.
```

## Найди ошибку

```lua run
local ammo = 3
local function turret()
    return {fire = function() ammo = ammo - 1 return ammo end}
end

local a, b = turret(), turret()
a.fire()
print(b.fire())
```

```text output
1
```

Обе турели делят один `ammo`. Перенеси `local ammo` внутрь `turret`.

```fill lua-q-1733
Турель должна вернуть себя целиком, чтобы вызовы шли цепочкой. Что поставить в пропуск?
---
local function turret()
    local ammo = 3
    local self = {}
    self.fire = function()
        ammo = ammo - 1
        return [[self|ammo|turret()]]
    end
    self.left = function() return ammo end
    return self
end
print(turret().fire().fire().left())
> Число не умеет стрелять, а `turret()` создал бы новую турель с полным запасом.
```

```work
Два способа сделать объект
Замыкания прячут данные, но на каждый объект создают новые функции. Метатаблицы делят функции на всех. Для десятка окон удобны первые, для тысячи пуль вторые. В чужом коде встретишь оба.
```

## Что запомнить

- Замыкания могут образовать объект.
- Состояние скрыто от прямого доступа.
- Своё состояние создают внутри заготовки.
