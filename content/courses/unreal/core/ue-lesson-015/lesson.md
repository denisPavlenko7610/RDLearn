# Персонаж и контроллер

В Unreal тело и голова живут отдельно. Тело это **Pawn**, голова это **Controller**. Игрок пересел в машину: голова та же, тело другое.

## Архив Горизонта

Вера взяла управление Реном на пять минут. Рен ровно прошёл через мастерскую и поставил чашку на полку. Все встали. Потом Рен взял управление Верой. Чашку до сих пор клеят.

## Голова ведёт тело

```cpp run
// Walker.h
#pragma once
#include "CoreMinimal.h"
#include "AIController.h"
#include "GameFramework/Character.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Walker.generated.h"

UCLASS()
class AMind : public AAIController {
    GENERATED_BODY()

public:
    AMind() { PrimaryActorTick.bCanEverTick = true; }

    virtual void Tick(float DeltaTime) override {
        Super::Tick(DeltaTime);
        if (APawn* Body = GetPawn()) Body->AddMovementInput(FVector::ForwardVector);
    }

protected:
    virtual void OnPossess(APawn* Body) override {
        Super::OnPossess(Body);
        UE_LOG(LogTemp, Log, TEXT("Веду %s"), *Body->GetName());
    }
};

UCLASS()
class AWalker : public ACharacter {
    GENERATED_BODY()

public:
    AWalker() {
        AIControllerClass = AMind::StaticClass();
        GetCharacterMovement()->MaxWalkSpeed = 300.f;
    }
};

// Level.cpp
#include "Walker.h"

void PlayLevel(UWorld* World) {
    AWalker* Walker = World->SpawnActor<AWalker>(FVector(0.f, 0.f, 88.f));
    Play(World, 2.f);
    UE_LOG(LogTemp, Log, TEXT("X = %.0f"), Walker->GetActorLocation().X);
}
```

```text output
LogTemp: Веду Walker_0
LogTemp: X = 570
```

- **`ACharacter`** это Pawn с ногами: капсула, модель и **`CharacterMovementComponent`**.
- **`AddMovementInput(куда)`** не двигает, а просит: «хочу туда». Скорость, склоны и стены считает компонент движения.
- Центр персонажа на высоте `88`: это половина роста капсулы.

```pairs ue-q-151
Кто есть кто
APawn = тело, в которое можно вселиться
ACharacter = тело, которое умеет ходить и прыгать
APlayerController = голова живого игрока
AAIController = голова врага
> Враг и игрок могут быть одного класса. Разница только в голове.
```

```quiz ue-q-152
Персонажа создали кодом во время игры, а он стоит и не слушает `AddMovementInput`. Почему?
- [ ] У него кончилась скорость
- [x] У него нет контроллера: сам он появляется только у тех, кто стоял на уровне заранее
- [ ] `AddMovementInput` работает только у игрока
> Поставь в конструкторе `AutoPossessAI = EAutoPossessAI::PlacedInWorldOrSpawned;` или позови `SpawnDefaultController()`.
```

## Прыжок

```cpp run
// Jumper.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Jumper.generated.h"

UCLASS()
class AJumper : public ACharacter {
    GENERATED_BODY()

public:
    AJumper() { GetCharacterMovement()->JumpZVelocity = 500.f; }

    virtual void Landed(const FHitResult& Hit) override {
        Super::Landed(Hit);
        UE_LOG(LogTemp, Log, TEXT("Приземлился через %.1f с"), GetWorld()->GetTimeSeconds());
    }
};

// Level.cpp
#include "Jumper.h"

void PlayLevel(UWorld* World) {
    AJumper* Jumper = World->SpawnActor<AJumper>(FVector(0.f, 0.f, 88.f));
    Play(World, 0.1f);
    Jumper->Jump();
    UE_LOG(LogTemp, Log, TEXT("В воздухе: %d"), Jumper->GetCharacterMovement()->IsFalling());
    Play(World, 2.f);
}
```

```text output
LogTemp: В воздухе: 1
LogTemp: Приземлился через 1.1 с
```

`Jump()`, `Landed` и `IsFalling()` уже есть у `ACharacter`. Второй прыжок в воздухе он сам не разрешит.

## Сменить тело

```cpp run
// Bodies.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "GameFramework/PlayerController.h"
#include "Bodies.generated.h"

UCLASS()
class ABody : public APawn {
    GENERATED_BODY()

public:
    virtual void PossessedBy(AController* Mind) override {
        Super::PossessedBy(Mind);
        UE_LOG(LogTemp, Log, TEXT("%s: в меня вселились"), *GetActorNameOrLabel());
    }
    virtual void UnPossessed() override {
        Super::UnPossessed();
        UE_LOG(LogTemp, Log, TEXT("%s: тишина"), *GetActorNameOrLabel());
    }
};

// Level.cpp
#include "Bodies.h"

void PlayLevel(UWorld* World) {
    ABody* Ren = World->SpawnActor<ABody>();
    ABody* Cart = World->SpawnActor<ABody>();
    Ren->SetActorLabel(TEXT("Рен"));
    Cart->SetActorLabel(TEXT("Тележка"));
    APlayerController* Player = World->SpawnActor<APlayerController>();
    Player->Possess(Ren);
    Player->Possess(Cart);
}
```

```text output
LogTemp: Рен: в меня вселились
LogTemp: Рен: тишина
LogTemp: Тележка: в меня вселились
```

**`Possess`** вселяет контроллер в тело. Старое тело он сначала отпускает сам. Счёт и имя игрока хранят у головы, поэтому пересадка их не теряет.

```compare unreal
AddMovementInput(GetActorForwardVector());
Player->Possess(Car);
=== unity
controller.Move(transform.forward * speed * Time.deltaTime);
> `CharacterController` двигает, а деления на тело и голову нет: его пишут сами.
=== godot
velocity = direction * speed
move_and_slide()
> `CharacterBody3D` с готовым скриптом-шаблоном.
=== roblox
humanoid:MoveTo(target)
> Персонаж с `Humanoid` создаётся сам для каждого игрока.
```

```work
Не пиши ходьбу сам
`CharacterMovementComponent` это тысячи строк про лестницы, склоны, воду и сеть. В проекте его настраивают, а не заменяют. Свой мотор пишут для машин, кораблей и всего, что не ходит. В новых проектах для них смотрят на плагин **Mover**.
```

## Что запомнить

- Pawn это тело, Controller это голова.
- `AddMovementInput` просит, двигает компонент движения.
- Без контроллера персонаж стоит.
