# Из чего собран актёр

Актёр сам по себе пустая коробка. Вид, звук, столкновения и здоровье добавляют **компоненты**. Собери один раз, и такой кусочек подойдёт и врагу, и бочке.

## Архив Горизонта

Рен собирал робота из того, что нашёл. Корень: табуретка. К ней чайник, к чайнику метла. Робот поехал. Чайник поехал с ним. Метла поехала с чайником. Табуретка гордо вела всех в стену.

## Дерево частей

```cpp run
// Robot.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Components/StaticMeshComponent.h"
#include "Robot.generated.h"

UCLASS()
class ARobot : public AActor {
    GENERATED_BODY()

public:
    ARobot() {
        Body = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Body"));
        RootComponent = Body;
        Hand = CreateDefaultSubobject<USceneComponent>(TEXT("Hand"));
        Hand->SetupAttachment(Body);
        Hand->SetRelativeLocation(FVector(50.f, 0.f, 80.f));
    }

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UStaticMeshComponent> Body;

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<USceneComponent> Hand;
};

// Level.cpp
#include "Robot.h"

void PlayLevel(UWorld* World) {
    ARobot* Robot = World->SpawnActor<ARobot>(FVector(1000.f, 0.f, 0.f));
    UE_LOG(LogTemp, Log, TEXT("Рука: %s"), *Robot->Hand->GetComponentLocation().ToString());
    Robot->SetActorLocation(FVector(0.f, 0.f, 0.f));
    UE_LOG(LogTemp, Log, TEXT("Рука: %s"), *Robot->Hand->GetComponentLocation().ToString());
}
```

```text output
LogTemp: Рука: X=1050.000 Y=0.000 Z=80.000
LogTemp: Рука: X=50.000 Y=0.000 Z=80.000
```

- **`CreateDefaultSubobject`** создаёт часть. Зовут его только в конструкторе.
- **`RootComponent`** это корень: его место и есть место актёра.
- **`SetupAttachment`** вешает часть на другую. Куда корень, туда и она.
- Место относительно хозяина **`Relative`**, место в мире **`World`** или просто `GetComponentLocation`.

```quiz ue-q-101
Робот уехал на метр вперёд. Что стало с `RelativeLocation` руки?
- [ ] Тоже прибавился метр
- [x] Ничего, рука висит там же относительно тела
- [ ] Обнулилось
> Относительно тела рука не двигалась. Изменилось её место в мире.
```

## Три вида

```pairs ue-q-102
Что умеет компонент
UActorComponent = поведение без места: здоровье, инвентарь
USceneComponent = есть место, но ничего не видно
UStaticMeshComponent = видимая модель и столкновения
UBoxComponent = невидимая коробка для касаний
> Каждый следующий вырастает из предыдущего. Берут самый простой, которого хватает.
```

## Свой компонент

```cpp run
// HealthComponent.h
#pragma once
#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "HealthComponent.generated.h"

UCLASS(ClassGroup = (Custom), meta = (BlueprintSpawnableComponent))
class UHealthComponent : public UActorComponent {
    GENERATED_BODY()

public:
    UPROPERTY(EditAnywhere, Category = "Здоровье")
    int32 Health = 100;

    void Damage(int32 Amount) {
        Health = FMath::Max(Health - Amount, 0);
        UE_LOG(LogTemp, Log, TEXT("%s: %d"), *GetOwner()->GetName(), Health);
    }
};

// Things.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "HealthComponent.h"
#include "Things.generated.h"

UCLASS()
class ABarrel : public AActor {
    GENERATED_BODY()

public:
    ABarrel() { Health = CreateDefaultSubobject<UHealthComponent>(TEXT("Health")); }

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UHealthComponent> Health;
};

UCLASS()
class ACloud : public AActor {
    GENERATED_BODY()
};

// Level.cpp
#include "Things.h"

void Hit(AActor* Actor) {
    if (UHealthComponent* Health = Actor->FindComponentByClass<UHealthComponent>()) {
        Health->Damage(30);
    } else {
        UE_LOG(LogTemp, Log, TEXT("%s: ничего не почувствовал"), *Actor->GetName());
    }
}

void PlayLevel(UWorld* World) {
    Hit(World->SpawnActor<ABarrel>());
    Hit(World->SpawnActor<ACloud>());
}
```

```text output
LogTemp: Barrel_0: 70
LogTemp: Cloud_0: ничего не почувствовал
```

Функция `Hit` не знает про бочку. Она спрашивает: «Есть ли у тебя здоровье?» Завтра здоровье появится у двери, и код удара не изменится. **`GetOwner()`** возвращает актёра, на котором висит компонент.

```bug ue-q-103
Игра останавливается ещё до начала. Какая строка виновата?
---
void ALamp::BeginPlay() {
    Super::BeginPlay();
    Light = CreateDefaultSubobject<UPointLightComponent>(TEXT("Light")); <-
    Light->SetupAttachment(RootComponent);
}
> `CreateDefaultSubobject` работает только в конструкторе. Во время игры берут `NewObject<…>(this)` и потом `RegisterComponent()`.
```

```compare unreal
Health = CreateDefaultSubobject<UHealthComponent>(TEXT("Health"));
auto* Found = Actor->FindComponentByClass<UHealthComponent>();
=== unity
[RequireComponent(typeof(Health))]
var found = other.GetComponent<Health>();
> Компоненты добавляют в редакторе, весь Unity построен на них.
=== godot
var health := $Health as Health
> Вместо компонентов дочерние узлы.
=== roblox
local health = model:FindFirstChild("Humanoid")
> Детали и объекты лежат внутри модели.
```

```work
Сначала состав, потом наследование
Соблазн такой: `AEnemy`, `AFlyingEnemy`, `AFlyingBurningEnemy`. Через месяц нужен горящий, но не летающий. Поэтому умения делают компонентами: полёт, огонь, здоровье. Враг собирается из них в редакторе, без нового класса.
```

## Что запомнить

- Компоненты создают в конструкторе.
- Корень водит за собой все привязанные части.
- Общее поведение живёт в своём компоненте.
