# Правила уровня

Кто решает, что игра выиграна? Где живёт счёт? Если всё это сложить в персонажа, счёт умрёт вместе с ним. В Unreal для этого уже есть **места**.

## Архив Горизонта

Вера написала правила настольной игры прямо на фишке Рена. Рен съел фишку. Случайно, она была из шоколада. Правила пришлось восстанавливать по вкусу. Теперь они на стене, крупно.

## Четыре места

```pairs ue-q-171
Где что живёт
правила: когда победа, кто где появится = GameMode
общее для всех: сколько собрано, сколько осталось = GameState
личное: очки и имя игрока = PlayerState
тело, которое бегает и гибнет = Pawn
> `GameMode` в сетевой игре есть только на сервере, чтобы никто не подправил правила. Остальные копируются игрокам.
```

## Игра в монеты

```cpp run
// CoinGame.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/GameStateBase.h"
#include "CoinGame.generated.h"

UCLASS()
class ACoinState : public AGameStateBase {
    GENERATED_BODY()

public:
    int32 Collected = 0;
};

UCLASS()
class ACoinGame : public AGameModeBase {
    GENERATED_BODY()

public:
    ACoinGame() { GameStateClass = ACoinState::StaticClass(); }

    void CollectCoin() {
        ACoinState* State = GetGameState<ACoinState>();
        ++State->Collected;
        UE_LOG(LogTemp, Log, TEXT("Монет: %d из %d"), State->Collected, Goal);
        if (State->Collected == Goal) UE_LOG(LogTemp, Log, TEXT("Победа!"));
    }

    UPROPERTY(EditDefaultsOnly, Category = "Правила")
    int32 Goal = 2;
};

UCLASS()
class ACoin : public AActor {
    GENERATED_BODY()

public:
    void Take() {
        if (ACoinGame* Game = GetWorld()->GetAuthGameMode<ACoinGame>()) Game->CollectCoin();
        Destroy();
    }
};

// Level.cpp
#include "CoinGame.h"

void PlayLevel(UWorld* World) {
    SetGameMode(World, ACoinGame::StaticClass());
    ACoin* First = World->SpawnActor<ACoin>();
    ACoin* Second = World->SpawnActor<ACoin>();
    Play(World, 0.1f);
    First->Take();
    Second->Take();
}
```

```text output
LogTemp: Монет: 1 из 2
LogTemp: Монет: 2 из 2
LogTemp: Победа!
```

`SetGameMode` играет роль поля **GameMode Override** в окне World Settings. **`GetAuthGameMode<T>()`** находит правила из любого актёра. Монета сообщает «меня взяли» и не решает, победа ли это.

```quiz ue-q-172
Полоска здоровья висит у каждого игрока. Где хранить здоровье, чтобы оно пропало вместе с телом?
- [x] В персонаже или его компоненте
- [ ] В `GameState`
- [ ] В `GameMode`
> Вопрос простой: кто должен исчезнуть вместе с этим значением? Очки переживают смерть тела, здоровье нет.
```

## Что запускает GameMode

```order ue-q-173
Уровень начался
1. Движок создаёт GameMode из настроек уровня
2. GameMode создаёт GameState
3. Создаётся PlayerController, а с ним PlayerState
4. Появляется тело DefaultPawnClass в точке PlayerStart
5. Контроллер вселяется в тело, у всех срабатывает BeginPlay
> Поэтому в `BeginPlay` любого актёра правила уже есть, их можно спрашивать.
```

## Очки игрока

```cpp run
// Score.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/PlayerState.h"
#include "Score.generated.h"

UCLASS()
class AScoreGame : public AGameModeBase {
    GENERATED_BODY()

public:
    AScoreGame() { DefaultPawnClass = ACharacter::StaticClass(); }

    void AddScore(APawn* Pawn, float Points) {
        if (APlayerState* State = Pawn->GetPlayerState()) State->SetScore(State->GetScore() + Points);
    }
};

// Level.cpp
#include "Score.h"
#include "Kismet/GameplayStatics.h"

void PlayLevel(UWorld* World) {
    SetGameMode(World, AScoreGame::StaticClass());
    Play(World, 0.1f);
    AScoreGame* Game = World->GetAuthGameMode<AScoreGame>();
    APlayerController* Player = UGameplayStatics::GetPlayerController(World, 0);
    Game->AddScore(Player->GetPawn(), 10.f);

    Player->GetPawn()->Destroy();
    Game->RestartPlayer(Player);
    Game->AddScore(Player->GetPawn(), 5.f);
    UE_LOG(LogTemp, Log, TEXT("Очки: %.0f, тело: %s"), Player->PlayerState->GetScore(), *Player->GetPawn()->GetName());
}
```

```text output
LogTemp: Очки: 15, тело: Character_1
```

Тело сменилось, очки остались. **`RestartPlayer`** создаёт новое тело и вселяет в него игрока.

```compare unreal
ACoinGame* Game = GetWorld()->GetAuthGameMode<ACoinGame>();
=== unity
var game = FindAnyObjectByType<CoinGame>();
> Готового места нет. Правила пишут своим классом, часто одиночкой или через DI.
=== godot
CoinGame.collect()
> Правила кладут в Autoload: он виден отовсюду и живёт между сценами.
=== roblox
-- ServerScriptService/CoinGame
leaderstats.Coins.Value += 1
> Правила в скриптах сервера, очки в папке `leaderstats`.
```

```work
GameMode не свалка
Через полгода в `GameMode` лежит всё: монеты, погода, задания, рыбалка. Лечится просто: `GameMode` решает, а считают компоненты и подсистемы. Удобная проверка: можно ли объяснить класс одним предложением без союза «и».
```

## Что запомнить

- `GameMode` правила, `GameState` общее, `PlayerState` личное.
- Предмет сообщает, решает `GameMode`.
- Очки переживают тело.
