# Поля в редакторе

Скорость, цвет и здоровье подбирают глазами, а не пересборкой кода. **`UPROPERTY`** выносит поле класса в редактор: его видно в панели **Details**, рядом с координатами.

## Архив Горизонта

Даша попросила поднять лампу на два сантиметра. Кай пересобрал проект. Потом ещё на один. Потом назад. К вечеру лампа висела там же, где утром, а Кай висел рядом.

## Что увидит дизайнер

```cpp run
// Lamp.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Lamp.generated.h"

UCLASS()
class ALamp : public AActor {
    GENERATED_BODY()

public:
    UPROPERTY(EditAnywhere, Category = "Свет")
    float Brightness = 60.f;

    UPROPERTY(EditAnywhere, Category = "Свет")
    FString Mood = TEXT("уютно");

    UPROPERTY(VisibleAnywhere, Category = "Счётчики")
    int32 TimesOn = 0;

    int32 Secret = 7;
};

// Level.cpp
#include "Lamp.h"

void PlayLevel(UWorld* World) {
    ALamp* Lamp = World->SpawnActor<ALamp>();
    ShowDetails(Lamp);
    SetInDetails(Lamp, TEXT("Brightness"), TEXT("90"));
    SetInDetails(Lamp, TEXT("TimesOn"), TEXT("5"));
    SetInDetails(Lamp, TEXT("Secret"), TEXT("8"));
    ShowDetails(Lamp);
}
```

```text output
Details: Lamp_0
  Свет | Brightness = 60.0
  Свет | Mood = уютно
  Счётчики | TimesOn = 0 (только смотреть)
Details: поле TimesOn нельзя менять в редакторе
Details: поле Secret в редакторе не видно
Details: Lamp_0
  Свет | Brightness = 90.0
  Свет | Mood = уютно
  Счётчики | TimesOn = 0 (только смотреть)
```

`ShowDetails` печатает то, что показала бы панель Details, а `SetInDetails` вводит туда значение. Это помощники урока, в движке их нет.

- **`EditAnywhere`**: видно и можно менять.
- **`VisibleAnywhere`**: видно, но менять нельзя.
- Без `UPROPERTY` поля в редакторе нет.
- **`Category`** собирает поля в группы.

```pairs ue-q-031
Какой пометкой открыть поле
скорость, которую подбирают на каждом враге = EditAnywhere
здоровье, одинаковое у всего вида = EditDefaultsOnly
сколько монет собрано за игру = VisibleAnywhere
промежуточный счётчик внутри функции = UPROPERTY не нужен
> `EditDefaultsOnly` меняют у класса целиком, а у отдельного врага на уровне уже нет. Поменьше крутилок, поменьше случайных ошибок.
```

## Класс и отдельный объект

В редакторе значение можно поменять у одного актёра или сразу в настройках класса: тогда его получат все **новые**.

```cpp run
// Door.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Door.generated.h"

UCLASS()
class ADoor : public AActor {
    GENERATED_BODY()

public:
    UPROPERTY(EditAnywhere, Category = "Дверь", meta = (ClampMin = "0", ClampMax = "180"))
    float OpenAngle = 90.f;
};

// Level.cpp
#include "Door.h"

void PlayLevel(UWorld* World) {
    SetInDetails(ADoor::StaticClass(), TEXT("OpenAngle"), TEXT("45"));
    ADoor* First = World->SpawnActor<ADoor>();
    ADoor* Second = World->SpawnActor<ADoor>();
    SetInDetails(Second, TEXT("OpenAngle"), TEXT("120"));
    UE_LOG(LogTemp, Log, TEXT("%.0f и %.0f"), First->OpenAngle, Second->OpenAngle);
}
```

```text output
LogTemp: 45 и 120
```

Число `90` в коде осталось, но до дверей не дошло: настройки класса важнее. У каждого класса есть образец, **Class Default Object**, и новые актёры списывают поля с него.

`meta` добавляет тонкости. `ClampMin` и `ClampMax` не дадут ввести в поле лишнее.

```quiz ue-q-032
В коде поменяли `Speed = 300.f` на `400.f`, а враги на уровне бегут по-старому. Почему?
- [ ] Код не собрался
- [x] В редакторе у них уже записано своё число, и оно важнее
- [ ] `UPROPERTY` не умеет `float`
> Рядом с изменённым полем в Details стоит жёлтая стрелка. Нажми её, и вернётся число из кода.
```

## Опечатка в пометке

```cpp run broken
// Lamp.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Lamp.generated.h"

UCLASS()
class ALamp : public AActor {
    GENERATED_BODY()

public:
    UPROPERTY(EditAnyWhere)
    float Brightness = 60.f;
};

// Level.cpp
#include "Lamp.h"

void PlayLevel(UWorld* World) {
    World->SpawnActor<ALamp>();
}
```

Пометки читает не компилятор, а отдельная программа, **Unreal Header Tool**. О ней будет целый урок.

```compare unreal
UPROPERTY(EditAnywhere, Category = "Свет")
float Brightness = 60.f;
=== unity
[SerializeField, Header("Свет")]
private float brightness = 60f;
> Открытые поля видны в инспекторе и без пометки.
=== godot
@export_group("Свет")
@export var brightness := 60.0
> Одно слово `@export`.
=== roblox
part:GetAttribute("Brightness")
> Своё число добавляют детали как атрибут.
```

```work
Названия читают люди
Дизайнер видит только имя поля и подсказку. `OpenAngle` понятно, `A2` нет. Комментарий над `UPROPERTY` превращается в подсказку при наведении, поэтому его пишут для коллег: в каких единицах, что будет при нуле.
```

## Что запомнить

- `EditAnywhere` менять, `VisibleAnywhere` смотреть.
- Число из редактора важнее числа из кода.
- `Category` и понятные имена экономят вопросы.
