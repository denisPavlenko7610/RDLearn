# Ветки на сервере

Ветка живёт у тебя, пока не отправишь её отдельно. На сервере у неё своя жизнь и своя метка.

## Архив Горизонта

Кай неделю рассказывал всем про новую передачу. «Послушайте!» Никто не услышал: запись всё это время лежала у Кая в столе. В столе она, говорят, очень хороша.

## Туда и обратно

```terminal git
server https://git.horizon.example/air.git
git clone https://git.horizon.example/air.git .
echo "20:00 погода" > air.txt
git add .
git commit -m "Начало"
git push
git clone https://git.horizon.example/air.git ~/delta
cd ~/delta
git config user.name Дельта
git switch -c robot-hour
echo "22:00 час робота" >> air.txt
git commit -am "Час робота"
git push -u origin robot-hour
cd ~/station
---
$ git switch -c jazz
> Новая ветка пока только у тебя.
$ echo "23:00 джаз" >> air.txt && git commit -am "Джаз"
> Коммит тоже.
$! git push
> Git не знает, в какую ветку на сервере отправлять, и сам подсказывает нужную команду.
$ git push -u origin jazz
> Ветка появилась на сервере, а Git запомнил пару. Дальше хватит `git push`.
$ git fetch
> А что нового у других? На сервере есть `robot-hour`.
$ git switch robot-hour
> Такой ветки у тебя не было, но есть `origin/robot-hour`. Git сам завёл местную копию и связал их.
```

```quiz git-q-111
Что такое `origin/jazz` в твоём репозитории?
- [x] Метка: где была ветка `jazz` на сервере при последней связи
- [ ] Сама ветка на сервере
- [ ] Ещё одна твоя ветка, в ней можно делать коммиты
> Сама она не обновляется, её двигают `fetch`, `pull` и `push`. Поэтому `origin/main` может отстать от настоящей.
```

## Уборка

Задача влита, ветка больше не нужна. Удалить её у себя и на сервере это два разных действия:

- `git branch -d jazz` убирает метку у тебя;
- `git push origin --delete jazz` убирает ветку на сервере;
- `git fetch --prune` стирает метки `origin/...`, которых на сервере больше нет.

```text
~/station $ git branch -a
  jazz
* main
  remotes/origin/jazz
  remotes/origin/main
~/station $ git fetch --prune
From https://git.horizon.example/air.git
 - [deleted]         (none)     -> origin/jazz
~/station $ git branch -d jazz
Deleted branch jazz (was 62d191f).
~/station $ git branch -a
* main
  remotes/origin/main
```

```quiz git-q-112
Коллега удалил ветку на сервере. Что стало с твоей местной?
- [x] Ничего, она на месте вместе с коммитами
- [ ] Исчезла после первого `git fetch`
- [ ] Стала пустой
> Копии независимы. Местную удаляют отдельно, когда она уже не нужна.
```

```work
Ветки удаляет робот
На GitHub есть галочка «Automatically delete head branches»: после слияния ветка на сервере пропадает сама. Местные метки чистит `git config --global fetch.prune true`. А `git branch -vv` показывает, какие ветки потеряли пару: у них написано `gone`. Без уборки через год в проекте сотни веток, и никто не помнит, какая из них живая.
```

## Что запомнить

- Первый раз ветку отправляют так: `git push -u origin имя`.
- Чужую ветку берут просто: `git fetch`, `git switch имя`.
- Удаляют отдельно у себя и на сервере.
