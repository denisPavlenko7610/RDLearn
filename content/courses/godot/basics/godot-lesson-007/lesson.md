# События нажатия и отпускания

Рация говорит, пока кнопку держат. Для этого программе нужны два момента: когда клавишу нажали и когда отпустили.

## Архив Горизонта

Рен ставит на стол педаль проверки. «Смена записывала два времени. Когда педаль нажали и когда отпустили».

## Два события

```gdscript
extends Node2D

@onready var status: Label = $Readout/Status


func _input(event: InputEvent) -> void:
	if event.is_action_pressed("station_confirm"):
		status.text = "Связь активна"
	elif event.is_action_released("station_confirm"):
		status.text = "Ожидание"
```

Удержали K на две секунды, и `_input` получил вот что:

| Время | Событие | Надпись |
|---|---|---|
| 0,0 с | нажатие | Связь активна |
| 0,5 с и дальше | повторы от клавиатуры | не меняется |
| 2,0 с | отпускание | Ожидание |

Пока клавишу держат, клавиатура шлёт повторы. `is_action_pressed` их пропускает, поэтому сообщение о нажатии одно.

```quiz gd-q-007
Когда истинно event.is_action_released(...)?
- [x] Когда кнопку отпустили
- [ ] Пока кнопку держат
- [ ] При запуске сцены
> Нажатие и отпускание приходят разными событиями.
```

```order
Ты держишь K и отпускаешь. Расставь, что происходит.
1. Приходит событие нажатия
2. Надпись становится «Связь активна»
3. Приходит событие отпускания
4. Надпись возвращается к «Ожидание»
> Между первым и третьим шагом может пройти сколько угодно времени.
```

## Частая ошибка

Обе надписи меняют в одной ветке:

```gdscript
if event.is_action_pressed("station_confirm"):
	status.text = "Связь активна"
	status.text = "Ожидание"
```

Текст поменяется дважды за один вызов, и на экране останется последний. Возврат должен ждать своего события в ветке `elif`.

```fill gd-q-018
Свет должен погаснуть, когда клавишу отпустят. Что вставить?
---
elif event.[[is_action_released|is_action_pressed|is_released]]("station_confirm"):
	$Light.visible = false
> Условие срабатывает один раз, в момент отпускания.
```

## Попробуй в проекте

Нажми K коротко, потом подержи. Надпись «Связь активна» должна жить ровно столько, сколько ты держишь клавишу. Добавь в каждую ветку `print` и проверь, что на одно удержание приходится две строки.

```compare godot
if event.is_action_pressed("talk"):
	start_talk()
elif event.is_action_released("talk"):
	stop_talk()
=== unity
talk.started += _ => StartTalk();
talk.canceled += _ => StopTalk();
> Подписываться не нужно: оба события приходят в одну функцию `_input`.
=== unreal
EnhancedInput->BindAction(TalkAction, ETriggerEvent::Started, this, &ARadio::StartTalk);
EnhancedInput->BindAction(TalkAction, ETriggerEvent::Completed, this, &ARadio::StopTalk);
> `Started` и `Completed` — это нажатие и отпускание в одном `if`.
=== roblox
UserInputService.InputBegan:Connect(startTalk)
UserInputService.InputEnded:Connect(stopTalk)
> Здесь тоже две стороны одного события, но клавишу проверяет имя действия.
```

```work
Держать удобно не всем
Прицел или бег с зажатой клавишей утомляет руку. Поэтому в настройках часто есть выбор «удерживать» или «переключать». Когда нажатие и отпускание разнесены по веткам, второй режим добавляют парой строк.
--- gdscript
if event.is_action_pressed("aim") and aim_toggle:
	aiming = not aiming
```

## Что запомнить

- Нажатие и отпускание — разные события.
- Каждое событие приходит один раз.
- Повторы удерживаемой клавиши `is_action_pressed` пропускает.
