# Состояние удерживаемой клавиши

Машина едет, пока держат газ. Ждать событий здесь неудобно: проще каждый кадр спрашивать «клавишу всё ещё держат?».

## Архив Горизонта

Иона глядит на полосу связи. «По щелчку знаешь, когда линия открылась. Чтобы показать, что она всё ещё открыта, нужен индикатор».

## Вопрос каждый кадр

Игра рисует экран десятки раз в секунду. Каждая такая картинка называется кадром, и перед ней Godot вызывает `_process`. Добавь к корню `input_panel.tscn` надпись `HoldState` и допиши скрипт:

```gdscript
@onready var hold_state: Label = $HoldState


func _process(_delta: float) -> void:
	if Input.is_action_pressed("station_confirm"):
		hold_state.text = "Удержание"
	else:
		hold_state.text = "Отпущено"
```

`Input` с большой буквы хранит состояние клавиш прямо сейчас. Параметр `_delta` — время с прошлого кадра. Здесь он не нужен, и подчёркивание в начале имени говорит об этом редактору.

```quiz gd-q-008
Как узнать, что действие всё ещё удерживают?
- [x] Input.is_action_pressed в _process
- [ ] Только по событию нажатия
- [ ] По названию узла
> `_process` вызывается каждый кадр и каждый раз спрашивает заново.
```

## Событие или состояние

```pairs
Что взять для каждой задачи?
Открыть дверь = event.is_action_pressed в _input
Ехать вперёд = Input.is_action_pressed в _process
Выстрелить один раз, проверяя в _process = Input.is_action_just_pressed
> Разовое действие ждёт события, непрерывное спрашивает о состоянии.
```

`Input.is_action_just_pressed` истинно только в том кадре, когда клавишу нажали. С ним разовое действие можно проверять и в `_process`.

```bug
За одно нажатие должна открыться одна дверь, а счётчик улетает к сотне. Где причина?
---
func _process(_delta: float) -> void:
	if Input.is_action_pressed("station_confirm"): <-
		doors += 1
> Клавиша нажата много кадров подряд, и каждый кадр прибавляет дверь. Нужно `is_action_just_pressed`.
```

## Попробуй в проекте

Два коротких нажатия и одно длинное: `HoldState` должен повторить их точь-в-точь. Не оставляй в `_process` вызов `print`: он напишет десятки строк в секунду, и в **Output** ничего не найти.

```compare godot
func _process(_delta: float) -> void:
	if Input.is_action_pressed("gas"):
		drive()
=== unity
void Update()
{
    if (gas.IsPressed()) Drive();
}
> `_process` — это `Update`. А `is_action_just_pressed` — это `WasPressedThisFrame`.
=== unreal
void ACar::Tick(float DeltaTime)
{
    if (bGasPressed) Drive();
}
> `_process` — это `Tick`. Включать его не нужно, хватает написать функцию.
=== roblox
RunService.PreSimulation:Connect(function()
    if UserInputService:IsKeyDown(Enum.KeyCode.W) then drive() end
end)
> Подписки нет: Godot сам вызывает `_process` у каждого узла, где она написана.
```

```work
Каждый кадр проверяют только то, что меняется каждый кадр
Функция `_process` у тысячи монет — это тысяча вызовов на каждый кадр, даже если монеты просто лежат. Счёт, здоровье и открытую дверь обновляют по сигналу, а в `_process` оставляют движение и ввод.
--- gdscript
set_process(false)  # монета лежит, проверять нечего
```

## Что запомнить

- `event` рассказывает, что случилось, `Input` — что происходит сейчас.
- `_process` вызывается перед каждым кадром.
- Для разового действия в `_process` есть `is_action_just_pressed`.
