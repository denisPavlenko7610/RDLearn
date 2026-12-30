# Правила имён и сборки

До компилятора твой заголовок читает ещё одна программа: **Unreal Header Tool**, коротко UHT. Она находит `UCLASS` и `UPROPERTY` и дописывает код за тебя. Взамен просит порядка.

## Архив Горизонта

Вера ввела буквы: О для отвёрток, Ч для чашек. На следующий день пришёл Рен с ящиком. На ящике было написано «Щ». «Что внутри?» — «Щё не знаю». Вера ввела ещё одно правило.

## Кто на какую букву

```pairs ue-q-051
С чего начинается имя
AEnemy = актёр: стоит на уровне
UHealthComponent = другой объект движка
FItemData = простая структура
EDoorState = перечисление
bIsOpen = поле bool
> Буква сразу говорит, как с типом обращаться: `A` создают через `SpawnActor`, `U` через `NewObject`, `F` просто объявляют.
```

Правило не для красоты. Ошибёшься, и сборка остановится:

```cpp run broken
// Enemy.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Enemy.generated.h"

UCLASS()
class Enemy : public AActor {
    GENERATED_BODY()
};

// Level.cpp
#include "Enemy.h"

void PlayLevel(UWorld* World) {
    World->SpawnActor<Enemy>();
}
```

## Что пишет UHT

```diagram
Door.h <data> | твой заголовок | UCLASS, UPROPERTY
UHT <step> | читает пометки | до компилятора

Door.generated.h <data> | код за тебя | руками не трогать

Компилятор <step> | собирает всё вместе | обычный C++
---
Door.h -> UHT
UHT -> Door.generated.h
Door.h -> Компилятор
Door.generated.h -> Компилятор
---
1. Door.h > UHT: UHT ищет слова UCLASS, UPROPERTY и UFUNCTION
2. UHT > Door.generated.h: И пишет файл: имя класса, список полей, Super, StaticClass
3. Door.generated.h > Компилятор: GENERATED_BODY() превращается в код из этого файла
> Поэтому движок знает имена твоих полей во время игры. Обычный C++ после сборки их забывает.
```

Отсюда два железных правила:

- `#include "Door.generated.h"` стоит **последним** из всех `include`.
- `GENERATED_BODY()` это первая строка внутри класса.

```cpp run broken
// Door.h
#pragma once
#include "CoreMinimal.h"
#include "Door.generated.h"
#include "GameFramework/Actor.h"

UCLASS()
class ADoor : public AActor {
    GENERATED_BODY()
};

// Level.cpp
#include "Door.h"

void PlayLevel(UWorld* World) {
    World->SpawnActor<ADoor>();
}
```

```bug ue-q-052
Где ошибка в этом заголовке?
---
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Door.generated.h"
UCLASS()
class ADoor : public AActor { <-
public:
    UPROPERTY(EditAnywhere)
    float Angle = 90.f;
};
> После скобки нет `GENERATED_BODY()`. Без неё код из `Door.generated.h` вставить некуда.
```

## Имена во время игры

Раз движок знает поля, их можно найти по имени. На этом стоят редактор, сохранения и Blueprint.

```cpp run
// Door.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Door.generated.h"

UENUM(BlueprintType)
enum class EDoorState : uint8 { Closed, Open, Stuck };

UCLASS()
class ADoor : public AActor {
    GENERATED_BODY()

public:
    UPROPERTY(EditAnywhere, Category = "Дверь")
    EDoorState State = EDoorState::Closed;
};

// Level.cpp
#include "Door.h"

void PlayLevel(UWorld* World) {
    ADoor* Door = World->SpawnActor<ADoor>();
    SetInDetails(Door, TEXT("State"), TEXT("Stuck"));
    UE_LOG(LogTemp, Log, TEXT("%s"), *UEnum::GetValueAsString(Door->State));
    UE_LOG(LogTemp, Log, TEXT("%s"), *Door->GetClass()->GetName());
    UE_LOG(LogTemp, Log, TEXT("%d"), Door->IsA<AActor>());
}
```

```text output
LogTemp: EDoorState::Stuck
LogTemp: Door
LogTemp: 1
```

Имя класса вернулось без буквы `A`: в редакторе она не нужна. А перечислению движка нужны `UENUM()` и тип **`uint8`**.

```quiz ue-q-053
В `UPROPERTY` положили `std::string`. Что будет?
- [ ] Всё хорошо, это же C++
- [x] UHT остановит сборку: он знает только типы движка
- [ ] Поле просто не покажут
> Внутри функции `std::string` можно. Но в полях движка живут `FString`, `TArray` и `TMap`: их умеют показать, сохранить и передать по сети.
```

```compare unreal
UCLASS()
class ADoor : public AActor {
    GENERATED_BODY()
};
=== unity
public class Door : MonoBehaviour { }
> Имена полей C# помнит сам, лишнего кода не нужно.
=== godot
class_name Door
extends Node3D
> Скрипт читают прямо во время игры.
=== roblox
local Door = {}
Door.__index = Door
> Классов в Luau нет, их собирают из таблиц.
```

```work
Собери, потом ругайся
Ошибку UHT видно первой, а под ней ещё сорок странных: «unknown type». Читай сверху и чини одну. Если редактор ведёт себя странно после правки заголовка, закрой его и собери проект из Visual Studio или Rider. Live Coding хорош для `.cpp`, а новые поля ему даются хуже.
```

## Что запомнить

- `A` актёр, `U` объект, `F` структура, `E` перечисление, `b` флаг.
- `*.generated.h` последним, `GENERATED_BODY()` первой строкой класса.
- Ошибки читай сверху вниз.
