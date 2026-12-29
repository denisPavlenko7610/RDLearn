# Карта ввода

Кому-то удобна клавиша K, кому-то L, а кто-то играет с геймпада. Если код знает только команду «подтвердить», клавиши можно менять без правок скрипта.

## Архив Горизонта

Мира перелистывает журнал смены. «У старой панели была круглая кнопка, у новой квадратная. В журнале обе проходили как вызов связи».

## Команда вместо клавиши

Имя команды в Godot называется **действием**. Клавиши к нему привязывают в карте ввода.

1. Сохрани копию `panel.tscn` под именем `input_panel.tscn`. Отсоедини от корня старый скрипт и прикрепи новый: `input_panel.gd`. Старое подключение кнопки удали в панели **Signals**.
2. Открой **Project → Project Settings → Input Map** и добавь действие `station_confirm`.
3. Нажми **+** рядом с ним и добавь клавишу K, потом так же L.

```diagram
K <actor> | клавиша
L <actor> | клавиша

station_confirm <data> | действие в Input Map

input_panel.gd <class> | скрипт
  _input(event)
---
K -> station_confirm
L -> station_confirm
station_confirm -> input_panel.gd: нажато
---
1. K > station_confirm: Нажали K. Карта ввода находит действие.
2. station_confirm > input_panel.gd: Скрипт спрашивает о действии, а не о клавише.
3. L > station_confirm: Нажали L. Действие то же, поэтому и ответ тот же.
> Сменить клавишу можно в настройках, скрипт об этом не узнает.
```

```gdscript
extends Node2D


func _input(event: InputEvent) -> void:
	if event.is_action_pressed("station_confirm"):
		print("Связь подтверждена")
```

Godot вызывает `_input` для каждого события: нажатия, отпускания, движения мыши. Условие `event.is_action_pressed(...)` пропускает только нажатие нужного действия.

```quiz gd-q-006
Зачем заводить действие в Input Map?
- [x] Чтобы код знал имя команды, а не клавиши
- [ ] Чтобы ускорить сцену
- [ ] Чтобы скрыть клавиатуру
> К одному действию можно привязать несколько клавиш.
```

## Частая ошибка

Имя действия в коде — обычный текст, опечатку редактор не подчеркнёт. Godot сообщит о ней только при запуске: такого действия нет в `InputMap`.

```bug
Действие в Input Map называется `station_confirm`. Почему нажатие не срабатывает?
---
func _input(event: InputEvent) -> void:
	if event.is_action_pressed("station_confrim"): <-
		print("Связь подтверждена")
> В имени перепутаны буквы. Скопируй имя из Input Map или вынеси его в константу.
```

## Попробуй в проекте

Запусти `input_panel.tscn` через F6 и щёлкни по игре. K и L дают по одной одинаковой строке, J не делает ничего. Потом замени K на пробел в Input Map и убедись, что скрипт трогать не пришлось.

```compare godot
if event.is_action_pressed("station_confirm"):
	print("Связь подтверждена")
=== unity
InputAction confirm = InputSystem.actions.FindAction("StationConfirm");
if (confirm.WasPressedThisFrame())
    Debug.Log("Связь подтверждена");
> Input Map — это те же Input Actions, один общий список на проект. Проверку пишут в обработчике события, а не в `Update`.
=== unreal
EnhancedInput->BindAction(ConfirmAction, ETriggerEvent::Started, this, &AStation::Confirm);
> Вместо контекстов ввода одна карта на проект, а действие находят по имени.
=== roblox
ContextActionService:BindAction("StationConfirm", confirm, false, Enum.KeyCode.K)
> Имя действия тоже строка, но клавиши задают в настройках проекта, а не в коде.
```

```work
Клавиши отдают игроку
Экран «Управление» есть почти в каждой игре, и без него плохо людям с другой раскладкой или с одной рабочей рукой. Действия делают такой экран простым: клавишу меняют через `InputMap` во время игры, а выбор сохраняют в файл.
--- gdscript
InputMap.action_erase_events("station_confirm")
InputMap.action_add_event("station_confirm", new_key)
```

## Что запомнить

- Действие — имя команды, клавиши к нему привязывают в Input Map.
- `_input` получает все события, нужное выбирают условием.
- Имя действия в коде должно совпадать буква в букву.
