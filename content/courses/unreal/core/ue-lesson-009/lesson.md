# Создать и узнать

Пушка создаёт снаряды, башня монстров, сундук монеты. Код не должен знать, **какой** именно снаряд: пусть его выберет дизайнер. А когда актёр прилетел, нужно узнать, кто он.

## Архив Горизонта

Марк поставил охрану: «Кто идёт?» — «Актёр». — «Проходи». Прошёл игрок, стул и туман. Все они честно назвались актёрами. Марк добавил второй вопрос. Туман его не понял и остался снаружи.

## Класс как настройка

```cpp run
// Bolt.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Bolt.generated.h"

UCLASS()
class ABolt : public AActor {
    GENERATED_BODY()

public:
    UPROPERTY(EditAnywhere)
    int32 Damage = 10;
};

UCLASS()
class AFireBolt : public ABolt {
    GENERATED_BODY()

public:
    AFireBolt() { Damage = 40; }
};

// Tower.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Bolt.h"
#include "Tower.generated.h"

UCLASS()
class ATower : public AActor {
    GENERATED_BODY()

public:
    UPROPERTY(EditAnywhere, Category = "Башня")
    TSubclassOf<ABolt> BoltClass = ABolt::StaticClass();

    void Fire() {
        FActorSpawnParameters Parameters;
        Parameters.Owner = this;
        ABolt* Bolt = GetWorld()->SpawnActor<ABolt>(BoltClass, FVector(0.f, 0.f, 100.f), FRotator::ZeroRotator, Parameters);
        if (Bolt) UE_LOG(LogTemp, Log, TEXT("%s, урон %d"), *Bolt->GetName(), Bolt->Damage);
    }
};

// Level.cpp
#include "Tower.h"

void PlayLevel(UWorld* World) {
    ATower* Tower = World->SpawnActor<ATower>();
    Tower->Fire();
    SetInDetails(Tower, TEXT("BoltClass"), TEXT("FireBolt"));
    Tower->Fire();
}
```

```text output
LogTemp: Bolt_0, урон 10
LogTemp: FireBolt_0, урон 40
```

- **`TSubclassOf<ABolt>`** хранит класс. В редакторе это список: сам `ABolt` и все его наследники, в том числе сделанные в Blueprint.
- **`GetWorld()->SpawnActor<ABolt>(Класс, место, поворот)`** создаёт.
- Класса нет или место занято, вернётся `nullptr`. Проверяй.

```quiz ue-q-091
Чем `TSubclassOf<ABolt>` лучше, чем просто `UClass*`?
- [ ] Работает быстрее
- [x] В списке редактора будут только снаряды, стул туда не выбрать
- [ ] Создаёт актёра сам
> Ошибку не дают сделать ещё в редакторе. Это лучший вид защиты.
```

## Кто перед тобой

**`Cast<T>`** спрашивает: «Ты случайно не T?» Да, вернёт указатель нужного типа. Нет, вернёт `nullptr`.

```cpp run
// Guests.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Guests.generated.h"

UCLASS()
class APerson : public AActor {
    GENERATED_BODY()

public:
    FString Who = TEXT("гость");
};

UCLASS()
class AFog : public AActor {
    GENERATED_BODY()
};

// Level.cpp
#include "Guests.h"

void Check(AActor* Actor) {
    if (const APerson* Person = Cast<APerson>(Actor)) {
        UE_LOG(LogTemp, Log, TEXT("Проходи, %s"), *Person->Who);
    } else {
        UE_LOG(LogTemp, Log, TEXT("%s, постой снаружи"), *Actor->GetName());
    }
}

void PlayLevel(UWorld* World) {
    APerson* Kai = World->SpawnActor<APerson>();
    Kai->Who = TEXT("Кай");
    Check(Kai);
    Check(World->SpawnActor<AFog>());
}
```

```text output
LogTemp: Проходи, Кай
LogTemp: Fog_0, постой снаружи
```

Объявление прямо в `if` это обычай: внутри указатель точно не пустой, а снаружи его нет.

```bug ue-q-092
Где игра упадёт, если в зону въедет тележка?
---
void AZone::Enter(AActor* Other) {
    APlayerPawn* Player = Cast<APlayerPawn>(Other);
    Player->Heal(10); <-
}
> У тележки `Cast` вернёт `nullptr`, а его никто не проверил. Нужно `if (APlayerPawn* Player = Cast<APlayerPawn>(Other))`.
```

## Найти на уровне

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
    bool bIsOn = false;
};

// Level.cpp
#include "Lamp.h"
#include "EngineUtils.h"
#include "Kismet/GameplayStatics.h"

void PlayLevel(UWorld* World) {
    for (int32 Index = 0; Index < 3; ++Index) World->SpawnActor<ALamp>();

    for (TActorIterator<ALamp> It(World); It; ++It) It->bIsOn = true;

    TArray<AActor*> Found;
    UGameplayStatics::GetAllActorsOfClass(World, ALamp::StaticClass(), Found);
    UE_LOG(LogTemp, Log, TEXT("Ламп: %d, первая %d"), Found.Num(), Cast<ALamp>(Found[0])->bIsOn);
}
```

```text output
LogTemp: Ламп: 3, первая 1
```

Оба способа обходят весь уровень. Раз в начале игры можно, каждый кадр нельзя.

```order ue-q-093
Башня стреляет выбранным снарядом
1. Дизайнер выбирает класс в поле BoltClass
2. GetWorld()->SpawnActor создаёт актёра этого класса
3. Проверить, что вернулся не nullptr
4. Настроить снаряд: урон, хозяин
> Обычно `BeginPlay` снаряда срабатывает ещё внутри `SpawnActor`. Поэтому то, что нужно ему сразу, передают через `Parameters` или `SpawnActorDeferred`.
```

```compare unreal
TSubclassOf<ABolt> BoltClass;
ABolt* Bolt = GetWorld()->SpawnActor<ABolt>(BoltClass, Place, Turn);
if (AEnemy* Enemy = Cast<AEnemy>(Other)) { }
=== unity
[SerializeField] Bolt boltPrefab;
var bolt = Instantiate(boltPrefab, place, turn);
if (other.TryGetComponent(out Enemy enemy)) { }
> Копируют готовый образец, а узнают по компоненту.
=== godot
@export var bolt_scene: PackedScene
var bolt = bolt_scene.instantiate()
if other is Enemy: pass
> Созданный узел ещё надо добавить: `add_child(bolt)`.
=== roblox
local bolt = template:Clone()
if other:HasTag("Enemy") then end
> Копируют образец, узнают по метке.
```

```work
Cast это связь
Каждый `Cast<ABoss>` заставляет файл знать про босса. Дверь, которая знает про игрока, босса и лифт, тащит за собой пол-игры. Когда таких вопросов становится больше двух, берут интерфейс или событие. Они в следующем модуле.
```

## Что запомнить

- `TSubclassOf` даёт выбрать класс в редакторе.
- `Cast` и проверка живут в одном `if`.
- Поиск по всему уровню не для `Tick`.
