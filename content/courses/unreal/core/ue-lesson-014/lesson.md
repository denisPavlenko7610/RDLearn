# Интерфейсы и урон

Игрок жмёт «Е». Дверь должна открыться, сундук отдать монеты, кот мяукнуть. Общего родителя у них нет и не нужно: хватит **интерфейса**, обещания «меня можно потрогать».

## Архив Горизонта

Арсен написал список «Что делать, если нажать Е». Двести строк, по одной на предмет. Потом принесли новый стул. Арсен посмотрел на список, на стул и сел на него. Так список и закончился.

## Обещание «меня можно использовать»

```cpp run
// Usable.h
#pragma once
#include "CoreMinimal.h"
#include "UObject/Interface.h"
#include "Usable.generated.h"

UINTERFACE()
class UUsable : public UInterface {
    GENERATED_BODY()
};

class IUsable {
    GENERATED_BODY()

public:
    virtual void Use(AActor* Who) = 0;
};

// Things.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Usable.h"
#include "Things.generated.h"

UCLASS()
class ADoor : public AActor, public IUsable {
    GENERATED_BODY()

public:
    virtual void Use(AActor* Who) override { UE_LOG(LogTemp, Log, TEXT("Дверь открылась")); }
};

UCLASS()
class ACat : public AActor, public IUsable {
    GENERATED_BODY()

public:
    virtual void Use(AActor* Who) override { UE_LOG(LogTemp, Log, TEXT("Мяу")); }
};

UCLASS()
class ACloud : public AActor {
    GENERATED_BODY()
};

// Level.cpp
#include "Things.h"

void PressE(AActor* Actor) {
    if (IUsable* Usable = Cast<IUsable>(Actor)) {
        Usable->Use(nullptr);
    } else {
        UE_LOG(LogTemp, Log, TEXT("%s: ничего"), *Actor->GetName());
    }
}

void PlayLevel(UWorld* World) {
    PressE(World->SpawnActor<ADoor>());
    PressE(World->SpawnActor<ACat>());
    PressE(World->SpawnActor<ACloud>());
}
```

```text output
LogTemp: Дверь открылась
LogTemp: Мяу
LogTemp: Cloud_0: ничего
```

Классов два. **`UUsable`** пустой, он нужен движку. **`IUsable`** твой: в нём функции. Актёр наследует второй, с буквой `I`.

```quiz ue-q-141
Чем `Cast<IUsable>(Actor)` лучше, чем `Cast<ADoor>`, `Cast<ACat>` и `Cast<AChest>` подряд?
- [ ] Быстрее собирается
- [x] Новый предмет заработает, а код игрока менять не надо
- [ ] Так требует движок
> Вопрос изменился: не «кто ты», а «умеешь ли ты». На второй вопрос ответит и стул, которого ещё не придумали.
```

## Для дизайнеров тоже

Обычный интерфейс Blueprint не реализует. Нужен **`BlueprintNativeEvent`**, и зовут его по-особенному.

```cpp run
// Usable.h
#pragma once
#include "CoreMinimal.h"
#include "UObject/Interface.h"
#include "Usable.generated.h"

UINTERFACE(BlueprintType)
class UUsable : public UInterface {
    GENERATED_BODY()
};

class IUsable {
    GENERATED_BODY()

public:
    UFUNCTION(BlueprintCallable, BlueprintNativeEvent)
    void Use(AActor* Who);
};

// Lamp.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Usable.h"
#include "Lamp.generated.h"

UCLASS()
class ALamp : public AActor, public IUsable {
    GENERATED_BODY()

public:
    virtual void Use_Implementation(AActor* Who) override {
        bIsOn = !bIsOn;
        UE_LOG(LogTemp, Log, TEXT("%s"), bIsOn ? TEXT("свет") : TEXT("темно"));
    }

private:
    bool bIsOn = false;
};

// Level.cpp
#include "Lamp.h"

void PlayLevel(UWorld* World) {
    AActor* Actor = World->SpawnActor<ALamp>();
    if (Actor->Implements<UUsable>()) {
        IUsable::Execute_Use(Actor, nullptr);
        IUsable::Execute_Use(Actor, nullptr);
    }
}
```

```text output
LogTemp: свет
LogTemp: темно
```

- Пишешь тело в **`Use_Implementation`**.
- Проверяешь через **`Implements<UUsable>()`**, здесь буква `U`.
- Зовёшь **`IUsable::Execute_Use(Actor, …)`**: сработает и для класса, который сделали в Blueprint.

```pairs ue-q-142
Где какая буква
class ADoor : public AActor, public … = IUsable
Actor->Implements<…>() = UUsable
…::Execute_Use(Actor, Who) = IUsable, вызов
> `U` это карточка для движка, `I` это сами функции. Путают все и всегда, подсказка рядом не помешает.
```

## Урон уже придуман

Для урона свой интерфейс не нужен: он встроен в каждого актёра.

```cpp run
// Slime.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Slime.generated.h"

UCLASS()
class ASlime : public AActor {
    GENERATED_BODY()

public:
    virtual float TakeDamage(float Amount, const FDamageEvent& Event, AController* EventInstigator, AActor* Causer) override {
        const float Real = Super::TakeDamage(Amount, Event, EventInstigator, Causer);
        Health -= Real;
        UE_LOG(LogTemp, Log, TEXT("Слизень: %.0f, обидел %s"), Health, *Causer->GetName());
        return Real;
    }

private:
    float Health = 50.f;
};

// Level.cpp
#include "Slime.h"
#include "Kismet/GameplayStatics.h"

void PlayLevel(UWorld* World) {
    ASlime* Slime = World->SpawnActor<ASlime>();
    AActor* Slipper = World->SpawnActor<AActor>();
    UGameplayStatics::ApplyDamage(Slime, 20.f, nullptr, Slipper, nullptr);
    UGameplayStatics::ApplyDamage(Slipper, 20.f, nullptr, Slime, nullptr);
}
```

```text output
LogTemp: Слизень: 30, обидел Actor_0
```

**`ApplyDamage`** бьёт любого актёра. Кто переопределил **`TakeDamage`**, тот почувствует. Тапок не почувствовал.

```compare unreal
if (Actor->Implements<UUsable>()) IUsable::Execute_Use(Actor, Who);
=== unity
if (other.TryGetComponent(out IUsable usable)) usable.Use(who);
> Интерфейсы C# находят прямо среди компонентов.
=== godot
if other.has_method("use"): other.use(who)
> Утиная проверка: есть метод, значит, умеет.
=== roblox
if part:HasTag("Usable") then use(part, player) end
> Предмету ставят метку через `CollectionService`.
```

```work
Интерфейс, компонент или событие
Нужны и данные, и поведение, например здоровье: **компонент**. Каждый отвечает по-своему и данных общих нет: **интерфейс**. Издателю всё равно, кто слушает: **событие**. Эти три ответа закрывают почти все вопросы «как связать А и Б».
```

## Что запомнить

- `U` для движка, `I` для функций.
- Для Blueprint: `_Implementation` и `Execute_`.
- Урон встроен: `ApplyDamage` и `TakeDamage`.
