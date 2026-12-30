# Свои события

Здоровье уменьшилось. Об этом хотят знать полоска на экране, звук и задание. Если здоровье станет звать каждого само, оно узнает про всю игру. Лучше пусть **объявляет**, а слушают те, кому надо.

## Архив Горизонта

Мира провела к колокольчику двери десять ниток: к чайнику, к коту, к Рену. Теперь гость звонил, чайник кипел, кот падал, Рен ронял. Потом она повесила объявление: «Звонок для всех». Ниток стало ноль. Рен всё равно уронил.

## Объявить, подписаться, сообщить

```cpp run
// HealthComponent.h
#pragma once
#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "HealthComponent.generated.h"

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnHealthChanged, int32, NewHealth);

UCLASS()
class UHealthComponent : public UActorComponent {
    GENERATED_BODY()

public:
    UPROPERTY(BlueprintAssignable)
    FOnHealthChanged OnHealthChanged;

    void Damage(int32 Amount) {
        Health = FMath::Max(Health - Amount, 0);
        OnHealthChanged.Broadcast(Health);
    }

private:
    int32 Health = 100;
};

// Robot.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "HealthComponent.h"
#include "Robot.generated.h"

UCLASS()
class ARobot : public AActor {
    GENERATED_BODY()

public:
    ARobot() { Health = CreateDefaultSubobject<UHealthComponent>(TEXT("Health")); }

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UHealthComponent> Health;

protected:
    virtual void BeginPlay() override {
        Super::BeginPlay();
        Health->OnHealthChanged.AddDynamic(this, &ARobot::ShowHealth);
    }

    UFUNCTION()
    void ShowHealth(int32 NewHealth) { UE_LOG(LogTemp, Log, TEXT("Полоска: %d"), NewHealth); }
};

// Level.cpp
#include "Robot.h"

void PlayLevel(UWorld* World) {
    ARobot* Robot = World->SpawnActor<ARobot>();
    Play(World, 0.1f);
    Robot->Health->Damage(30);
    Robot->Health->Damage(90);
}
```

```text output
LogTemp: Полоска: 70
LogTemp: Полоска: 0
```

1. **`DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam`** создаёт тип события. После имени идут пары «тип, имя», через запятую.
2. **`AddDynamic`** подписывает. Функции нужен `UFUNCTION()`.
3. **`Broadcast`** сообщает всем, кто подписан. Никого нет? Ничего страшного.

```quiz ue-q-131
Почему в объявлении `int32, NewHealth` стоит запятая между типом и именем?
- [x] Это макрос, а у макросов параметры разделяют запятой
- [ ] Опечатка, компилятор её прощает
- [ ] Так короче
> Число в имени это число параметров: `OneParam`, `TwoParams`, `ThreeParams`. Перепутаешь, и ошибка будет странной.
```

## Какие бывают

```pairs ue-q-132
Какое событие объявить
слушать могут и дизайнеры в Blueprint = DYNAMIC_MULTICAST
слушает много кого, но только C++ = MULTICAST без DYNAMIC
слушает один, и он возвращает ответ = DECLARE_DELEGATE_RetVal
> `DYNAMIC` ищет функцию по имени. Это медленнее, зато работает в Blueprint и сохраняется вместе с объектом.
```

```cpp run
// Bell.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Bell.generated.h"

DECLARE_MULTICAST_DELEGATE_TwoParams(FOnRing, const FString&, int32);

UCLASS()
class ABell : public AActor {
    GENERATED_BODY()

public:
    FOnRing OnRing;
};

UCLASS()
class ACat : public AActor {
    GENERATED_BODY()

public:
    void Jump(const FString& Who, int32 Times) { UE_LOG(LogTemp, Log, TEXT("Кот подпрыгнул %d раз"), Times); }
};

// Level.cpp
#include "Bell.h"

void PlayLevel(UWorld* World) {
    ABell* Bell = World->SpawnActor<ABell>();
    ACat* Cat = World->SpawnActor<ACat>();
    Bell->OnRing.AddUObject(Cat, &ACat::Jump);
    const FDelegateHandle Ren = Bell->OnRing.AddLambda([](const FString& Who, int32) {
        UE_LOG(LogTemp, Log, TEXT("Рен уронил поднос. Пришёл %s"), *Who);
    });

    Bell->OnRing.Broadcast(TEXT("Тимур"), 2);
    Bell->OnRing.Remove(Ren);
    Cat->Destroy();
    Bell->OnRing.Broadcast(TEXT("Кай"), 1);
    UE_LOG(LogTemp, Log, TEXT("Тишина"));
}
```

```text output
LogTemp: Кот подпрыгнул 2 раз
LogTemp: Рен уронил поднос. Пришёл Тимур
LogTemp: Тишина
```

Здесь параметры без имён, а подписывают через **`AddUObject`** или `AddLambda`. Уничтоженного кота событие пропустило само. Лямбда так не умеет: её отписывают по ручке.

```bug ue-q-133
Подписались, но событие не приходит. Где ошибка?
---
UPROPERTY(BlueprintAssignable)
FOnScore OnScore;
void ShowScore(int32 Score); <-
void AHud::BeginPlay() {
    Game->OnScore.AddDynamic(this, &AHud::ShowScore);
}
> Над `ShowScore` нет `UFUNCTION()`. Правило то же, что с касаниями: `AddDynamic` без него не живёт.
```

```compare unreal
OnHealthChanged.AddDynamic(this, &ARobot::ShowHealth);
OnHealthChanged.Broadcast(Health);
=== unity
health.Changed += ShowHealth;
Changed?.Invoke(value);
> События C#. Отписаться нужно самому, в `OnDisable`.
=== godot
health.changed.connect(show_health)
changed.emit(value)
> Сигналы. Отписка сама, когда узел удалён.
=== roblox
health.Changed:Connect(showHealth)
changed:Fire(value)
> Свои события делают через `BindableEvent`.
```

```work
Кто на кого подписан
Подписывается тот, кто знает больше. Полоска здоровья знает про здоровье, здоровье про полоску не знает. Тогда компонент можно перенести в другую игру, где полосок нет вовсе. Если стрелки пошли в обе стороны, остановись и подумай, кто тут главный.
```

## Что запомнить

- Издатель объявляет и зовёт `Broadcast`, слушателей он не знает.
- `AddDynamic` требует `UFUNCTION()`.
- `DYNAMIC` нужен для Blueprint.
