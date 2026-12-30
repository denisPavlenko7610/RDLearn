# Клавиши

Код не должен спрашивать «нажата ли W?». Он должен спрашивать «хочет ли игрок идти?». Какая это клавиша, кнопка или стик, решает отдельная настройка. Так устроен **Enhanced Input**.

## Архив Горизонта

Кай прописал прыжок на пробел. В коде, в девяти местах. Игрок попросил поменять кнопку. Кай поменял в восьми. С тех пор в подвале прыгают только пробелом, и все считают это загадкой подвала.

## Действие, набор клавиш, ответ

```cpp run
// Hero.h
#pragma once
#include "CoreMinimal.h"
#include "EnhancedInputComponent.h"
#include "EnhancedInputSubsystems.h"
#include "GameFramework/Character.h"
#include "GameFramework/GameModeBase.h"
#include "Hero.generated.h"

UCLASS()
class AHero : public ACharacter {
    GENERATED_BODY()

public:
    AHero() {
        JumpAction = CreateDefaultSubobject<UInputAction>(TEXT("IA_Jump"));
        Keys = CreateDefaultSubobject<UInputMappingContext>(TEXT("IMC_Default"));
        Keys->MapKey(JumpAction, EKeys::SpaceBar);
    }

    virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override {
        Super::SetupPlayerInputComponent(PlayerInputComponent);
        const APlayerController* Player = GetController<APlayerController>();
        if (auto* Input = ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(Player->GetLocalPlayer())) {
            Input->AddMappingContext(Keys, 0);
        }
        auto* Binder = CastChecked<UEnhancedInputComponent>(PlayerInputComponent);
        Binder->BindAction(JumpAction, ETriggerEvent::Started, this, &AHero::StartJump);
    }

    UPROPERTY(EditAnywhere, Category = "Ввод")
    TObjectPtr<UInputAction> JumpAction;

    UPROPERTY(EditAnywhere, Category = "Ввод")
    TObjectPtr<UInputMappingContext> Keys;

private:
    void StartJump() {
        UE_LOG(LogTemp, Log, TEXT("Прыг!"));
        Jump();
    }
};

UCLASS()
class AHeroGame : public AGameModeBase {
    GENERATED_BODY()

public:
    AHeroGame() { DefaultPawnClass = AHero::StaticClass(); }
};

// Level.cpp
#include "Hero.h"

void PlayLevel(UWorld* World) {
    SetGameMode(World, AHeroGame::StaticClass());
    Play(World, 0.2f);
    PressKey(World, EKeys::SpaceBar);
    Play(World, 0.5f);
    ReleaseKey(World, EKeys::SpaceBar);
}
```

```text output
LogTemp: Прыг!
```

1. **`UInputAction`** это желание: «прыгнуть». Клавиш в нём нет.
2. **`UInputMappingContext`** это набор: какая клавиша какое желание означает.
3. **`BindAction`** связывает желание с функцией.

Действия и наборы в проекте не создают кодом. Это файлы в Content Drawer: `IA_Jump`, `IMC_Default`. Их выбирают в полях персонажа. Здесь редактора нет, поэтому они собраны в конструкторе.

```diagram
Клавиша <actor> | Пробел | нажал игрок
IMC_Default <data> | набор клавиш | пробел значит прыжок

IA_Jump <data> | действие | «хочу прыгнуть»
AHero <class> | StartJump() | отвечает
---
Клавиша -> IMC_Default
IMC_Default -> IA_Jump
IA_Jump -> AHero
---
1. Клавиша > IMC_Default: Движок ищет клавишу в подключённых наборах
2. IMC_Default > IA_Jump: Набор говорит, что это прыжок
3. IA_Jump > AHero: Персонаж подписан на действие и прыгает
> Поменять клавишу или добавить геймпад можно в наборе. Персонаж об этом не узнает.
```

## Идти: число вместо кнопки

У ходьбы есть направление, поэтому действие отдаёт **значение**.

```cpp run
// Hero.h
#pragma once
#include "CoreMinimal.h"
#include "EnhancedInputComponent.h"
#include "EnhancedInputSubsystems.h"
#include "InputActionValue.h"
#include "GameFramework/Character.h"
#include "GameFramework/GameModeBase.h"
#include "Hero.generated.h"

UCLASS()
class AHero : public ACharacter {
    GENERATED_BODY()

public:
    AHero() {
        MoveAction = CreateDefaultSubobject<UInputAction>(TEXT("IA_Move"));
        MoveAction->ValueType = EInputActionValueType::Axis1D;
        Keys = CreateDefaultSubobject<UInputMappingContext>(TEXT("IMC_Default"));
        Keys->MapKey(MoveAction, EKeys::W);
        Keys->MapKey(MoveAction, EKeys::S).Modifiers.Add(CreateDefaultSubobject<UInputModifierNegate>(TEXT("Back")));
    }

    virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override {
        const APlayerController* Player = GetController<APlayerController>();
        ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(Player->GetLocalPlayer())->AddMappingContext(Keys, 0);
        auto* Binder = CastChecked<UEnhancedInputComponent>(PlayerInputComponent);
        Binder->BindAction(MoveAction, ETriggerEvent::Triggered, this, &AHero::Move);
    }

    UPROPERTY(EditAnywhere)
    TObjectPtr<UInputAction> MoveAction;

    UPROPERTY(EditAnywhere)
    TObjectPtr<UInputMappingContext> Keys;

private:
    void Move(const FInputActionValue& Value) { AddMovementInput(GetActorForwardVector(), Value.Get<float>()); }
};

UCLASS()
class AHeroGame : public AGameModeBase {
    GENERATED_BODY()

public:
    AHeroGame() { DefaultPawnClass = AHero::StaticClass(); }
};

// Level.cpp
#include "Hero.h"
#include "Kismet/GameplayStatics.h"

void PlayLevel(UWorld* World) {
    SetGameMode(World, AHeroGame::StaticClass());
    Play(World, 0.1f);
    const APawn* Hero = UGameplayStatics::GetPlayerPawn(World, 0);

    PressKey(World, EKeys::W);
    Play(World, 1.f);
    UE_LOG(LogTemp, Log, TEXT("W: X = %.0f"), Hero->GetActorLocation().X);
    ReleaseKey(World, EKeys::W);

    PressKey(World, EKeys::S);
    Play(World, 0.5f);
    UE_LOG(LogTemp, Log, TEXT("S: X = %.0f"), Hero->GetActorLocation().X);
}
```

```text output
LogTemp: W: X = 600
LogTemp: S: X = 300
```

Обе клавиши ведут к одному действию. **Модификатор** `Negate` меняет знак: `W` даёт `1`, `S` даёт `-1`.

```pairs ue-q-161
Когда звать функцию
Started = один раз, в момент нажатия
Triggered = каждый кадр, пока держат
Completed = один раз, когда отпустили
> Прыжок вешают на `Started`, ходьбу на `Triggered`, натянутый лук отпускают на `Completed`.
```

```quiz ue-q-162
Персонаж сел в машину, и клавиши должны значить другое. Что сделать?
- [ ] В каждой функции спрашивать, в машине ли он
- [x] Убрать набор пешехода и подключить набор водителя
- [ ] Завести вторую клавиатуру
> `RemoveMappingContext` и `AddMappingContext`. А число рядом это приоритет: у набора меню он выше, и меню перехватит клавишу первым.
```

```compare unreal
Binder->BindAction(JumpAction, ETriggerEvent::Started, this, &AHero::StartJump);
=== unity
jump.action.started += _ => Jump();
> Input System: те же действия, наборы и привязки, и файл настроек в проекте.
=== godot
if Input.is_action_just_pressed("jump"): jump()
> Действия и клавиши задают в настройках проекта, Input Map.
=== roblox
ContextActionService:BindAction("Jump", onJump, true, Enum.KeyCode.Space)
> Третий параметр сам нарисует кнопку на телефоне.
```

```work
Не нажимается? Идём по цепочке
Набор подключён? Файл действия выбран в полях персонажа? `BindAction` вызван? У персонажа есть контроллер? Команда консоли `showdebug enhancedinput` показывает на экране, какие действия сейчас живы. Чаще всего забыто второе: поле пустое.
```

## Что запомнить

- Действие это желание, клавиша живёт в наборе.
- `Started` один раз, `Triggered` каждый кадр.
- Значение берут через `Value.Get<float>()` или `Get<FVector2D>()`.
