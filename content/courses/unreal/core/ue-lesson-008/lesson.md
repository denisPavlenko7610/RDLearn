# UObject и сборщик мусора

В C++ ты освобождаешь память сам. В Unreal у объектов движка есть **сборщик мусора**: раз в минуту он убирает всех, на кого никто не ссылается. Но видит он только ссылки с пометкой `UPROPERTY`.

## Архив Горизонта

Ладу попросили прибраться. Она выбросила всё, что никому не записано. Уехали старый ящик, ржавый болт и новый велосипед Кая. «Ты же его не записал», сказала Лада. Кай теперь записывает всё. Даже Ладу.

## Записан или нет

```cpp run
// Gear.h
#pragma once
#include "CoreMinimal.h"
#include "UObject/Object.h"
#include "Gear.generated.h"

UCLASS()
class UGear : public UObject {
    GENERATED_BODY()

public:
    virtual void BeginDestroy() override {
        UE_LOG(LogTemp, Log, TEXT("Убрали %s"), *GetName());
        Super::BeginDestroy();
    }
};

// Robot.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Gear.h"
#include "Robot.generated.h"

UCLASS()
class ARobot : public AActor {
    GENERATED_BODY()

public:
    UPROPERTY()
    TObjectPtr<UGear> Kept;

    UGear* Forgotten = nullptr;
};

// Level.cpp
#include "Robot.h"

void PlayLevel(UWorld* World) {
    ARobot* Robot = World->SpawnActor<ARobot>();
    Robot->Kept = NewObject<UGear>(Robot);
    Robot->Forgotten = NewObject<UGear>(Robot);
    UE_LOG(LogTemp, Log, TEXT("Начинаем уборку"));
    CollectGarbage(GARBAGE_COLLECTION_KEEPFLAGS);
    UE_LOG(LogTemp, Log, TEXT("Цел: %s"), *Robot->Kept->GetName());
}
```

```text output
LogTemp: Начинаем уборку
LogTemp: Убрали Gear_1
LogTemp: Цел: Gear_0
```

Оба указателя держали шестерёнки одинаково крепко, но второй без **`UPROPERTY`**. Сборщик о нём не знает. Теперь `Forgotten` смотрит в пустоту, и обращаться к нему нельзя.

- **`NewObject<UGear>(Robot)`** создаёт объект. `new` для классов движка запрещён.
- **`TObjectPtr<UGear>`** это указатель для полей. Пользуются им как обычным.

```diagram
Уровень <data> | корень | живёт всегда

Robot <actor> | UPROPERTY Kept | стоит на уровне
Forgotten <data> | UGear_1 | ссылка без пометки

Kept <data> | UGear_0 | записан
---
Уровень -> Robot
Robot -> Kept: UPROPERTY
---
1. Уровень > Robot: Сборщик идёт от корня: все актёры уровня живы
2. Robot > Kept: По UPROPERTY он доходит до шестерёнки, она тоже жива
3. Forgotten: Сюда дороги нет, значит, это мусор
> Сборщик ходит только по записанным дорогам. Кого не нашёл, того убирает.
```

## Уничтоженный актёр

`Destroy()` убирает актёра с уровня сразу, но указатель на него об этом не узнаёт.

```cpp run
// Enemy.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Enemy.generated.h"

UCLASS()
class AEnemy : public AActor {
    GENERATED_BODY()
};

// Level.cpp
#include "Enemy.h"

void PlayLevel(UWorld* World) {
    AEnemy* Enemy = World->SpawnActor<AEnemy>();
    TWeakObjectPtr<AEnemy> Watched = Enemy;
    Play(World, 1.f);

    Enemy->Destroy();
    UE_LOG(LogTemp, Log, TEXT("nullptr? %d"), Enemy == nullptr);
    UE_LOG(LogTemp, Log, TEXT("IsValid? %d"), IsValid(Enemy));
    UE_LOG(LogTemp, Log, TEXT("Слабая ссылка: %d"), Watched.IsValid());
}
```

```text output
LogTemp: nullptr? 0
LogTemp: IsValid? 0
LogTemp: Слабая ссылка: 0
```

- **`IsValid(Enemy)`** проверяет и пустоту, и «уже уничтожен».
- **`TWeakObjectPtr`** не держит объект и сам становится пустым.

```pairs ue-q-081
Чем держать объект
шестерёнка, без которой робот не живёт = UPROPERTY() TObjectPtr
враг, за которым следит пушка = TWeakObjectPtr
найти и сразу использовать в функции = обычный указатель
структура FItem без движка = само значение
> Пушка не должна мешать врагу исчезнуть. Поэтому слабая ссылка, и проверка перед каждым выстрелом.
```

```quiz ue-q-082
Почему игра с забытым `UPROPERTY` часто ломается не сразу?
- [ ] Компилятор исправляет ошибку
- [x] Сборщик приходит примерно раз в минуту, до этого объект ещё цел
- [ ] Память в Unreal не освобождают
> Поэтому такие ошибки зовут «падает через минуту». Увидишь такое, сначала проверь пометки у полей.
```

```bug ue-q-083
Где поле, из-за которого игра упадёт через минуту?
---
UPROPERTY()
TObjectPtr<UInventory> Inventory;
UQuest* ActiveQuest; <-
TWeakObjectPtr<AActor> Target;
int32 Gold = 0;
> У `ActiveQuest` нет `UPROPERTY()`. Задание уберут при ближайшей уборке, а указатель останется.
```

```compare unreal
UPROPERTY()
TObjectPtr<UGear> Gear;
if (IsValid(Enemy)) { }
=== unity
private Gear gear;
if (enemy != null) { }
> Сборщик видит все ссылки. А `!= null` у объектов сцены тоже хитрый: он проверяет, не уничтожен ли объект.
=== godot
var gear: Gear
if is_instance_valid(enemy): pass
> Узлы удаляют сами через `queue_free()`, остальное считает ссылки.
=== roblox
part:Destroy()
> `Destroy` отвязывает деталь, память уберёт сборщик Luau.
```

```work
UObject и обычный C++
Не всё обязано быть `UObject`. Простые данные держат в `F`-структурах, а свои классы без движка в `TUniquePtr` и `TSharedPtr`: работают как `unique_ptr` и `shared_ptr`. Смешивать нельзя: `TSharedPtr` на `UObject` это верный путь к двойной уборке.
```

## Что запомнить

- Поле с объектом движка всегда с `UPROPERTY()`.
- Перед чужим актёром спрашивай `IsValid`.
- Следишь, но не владеешь: `TWeakObjectPtr`.
