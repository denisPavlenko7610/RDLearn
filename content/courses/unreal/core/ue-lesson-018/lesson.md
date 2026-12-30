# Подсистемы и сохранения

Уровень сменился, и всё на нём исчезло: монеты, правила, счёт. А кошелёк должен остаться. А завтра после перезапуска тоже. Для первого есть **подсистемы**, для второго **`SaveGame`**.

## Архив Горизонта

Лада записывала рекорды мелом на полу подвала. Каждый новый уровень подвала имел новый пол. Рекорды начинались с нуля, а мел кончался. Кто-то предложил блокнот. Блокнот оказался революцией.

## То, что живёт всю игру

```cpp run
// Wallet.h
#pragma once
#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "Engine/GameInstance.h"
#include "Wallet.generated.h"

UCLASS()
class UWallet : public UGameInstanceSubsystem {
    GENERATED_BODY()

public:
    void Add(int32 Amount) {
        Coins += Amount;
        UE_LOG(LogTemp, Log, TEXT("В кошельке %d"), Coins);
    }

private:
    int32 Coins = 0;
};

// Coin.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Wallet.h"
#include "Coin.generated.h"

UCLASS()
class ACoin : public AActor {
    GENERATED_BODY()

public:
    void Take() {
        GetGameInstance()->GetSubsystem<UWallet>()->Add(10);
        Destroy();
    }
};

// Level.cpp
#include "Coin.h"
#include "GameFramework/GameModeBase.h"

void PlayLevel(UWorld* World) {
    SetGameMode(World, AGameModeBase::StaticClass());
    ACoin* First = World->SpawnActor<ACoin>();
    ACoin* Second = World->SpawnActor<ACoin>();
    First->Take();
    Second->Take();
}
```

```text output
LogTemp: В кошельке 10
LogTemp: В кошельке 20
```

- **`GameInstance`** это объект всей запущенной игры. Уровни меняются, он остаётся.
- **Подсистема** висит на нём и создаётся сама. Регистрировать её нигде не нужно.
- Достают её через **`GetSubsystem<UWallet>()`**.

```pairs ue-q-181
Сколько живёт
UGameInstanceSubsystem = всю игру, через все уровни
UWorldSubsystem = один уровень
ULocalPlayerSubsystem = пока игрок в игре
> Ввод из прошлых уроков лежал как раз в подсистеме игрока. Теперь понятно, откуда взялось длинное имя.
```

## Сохранить и загрузить

```cpp run
// Progress.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/SaveGame.h"
#include "Progress.generated.h"

UCLASS()
class UProgress : public USaveGame {
    GENERATED_BODY()

public:
    UPROPERTY()
    int32 Coins = 0;

    UPROPERTY()
    TArray<FName> Doors;

    int32 Forgotten = 0;
};

// Level.cpp
#include "Progress.h"
#include "Kismet/GameplayStatics.h"

void PlayLevel(UWorld* World) {
    const FString Slot = TEXT("Main");
    UE_LOG(LogTemp, Log, TEXT("Есть сохранение: %d"), UGameplayStatics::DoesSaveGameExist(Slot, 0));

    UProgress* Saved = Cast<UProgress>(UGameplayStatics::CreateSaveGameObject(UProgress::StaticClass()));
    Saved->Coins = 120;
    Saved->Doors.Add(TEXT("Attic"));
    Saved->Forgotten = 7;
    UGameplayStatics::SaveGameToSlot(Saved, Slot, 0);

    const UProgress* Loaded = Cast<UProgress>(UGameplayStatics::LoadGameFromSlot(Slot, 0));
    UE_LOG(LogTemp, Log, TEXT("Монет %d, дверей %d, забыто %d"), Loaded->Coins, Loaded->Doors.Num(), Loaded->Forgotten);
}
```

```text output
LogTemp: Есть сохранение: 0
LogTemp: Монет 120, дверей 1, забыто 0
```

Поле без **`UPROPERTY`** не сохранилось: движок записывает только те, о которых знает. Имя слота станет файлом `Main.sav` в папке `Saved/SaveGames`.

```quiz ue-q-182
Игрок запустил игру впервые. Что вернёт `LoadGameFromSlot`?
- [ ] Пустой объект с нулями
- [x] `nullptr`, поэтому результат проверяют
- [ ] Остановит игру
> Обычно пишут так: загрузилось, берём, нет, создаём новый через `CreateSaveGameObject`.
```

```bug ue-q-183
После перезапуска уровень игрока всегда первый. Где ошибка?
---
UPROPERTY()
FString PlayerName;
UPROPERTY()
int32 Coins = 0;
int32 Level = 1; <-
UPROPERTY()
TArray<FName> Items;
> У `Level` нет `UPROPERTY()`. Сохранение молчит об этом: оно просто не видит поле.
```

```compare unreal
UGameplayStatics::SaveGameToSlot(Progress, TEXT("Main"), 0);
GetGameInstance()->GetSubsystem<UWallet>();
=== unity
File.WriteAllText(path, JsonUtility.ToJson(progress));
DontDestroyOnLoad(wallet);
> Готового файла сохранений нет: пишут JSON сами или берут библиотеку.
=== godot
var file = FileAccess.open("user://main.save", FileAccess.WRITE)
Wallet.add(10)
> Общие данные кладут в Autoload.
=== roblox
store:SetAsync(player.UserId, data)
> Сохраняют на сервере Roblox через `DataStoreService`.
```

```work
Сохранение живёт дольше кода
Через год поле переименуют, а у игроков останутся старые файлы. Поэтому в сохранение кладут номер версии и при загрузке поднимают старое до нового. А пишут файл через `AsyncSaveGameToSlot`: обычное сохранение на миг останавливает игру, и игрок видит рывок.
```

## Что запомнить

- Между уровнями данные держит подсистема.
- В файл попадают только поля с `UPROPERTY`.
- Загрузка может вернуть `nullptr`.
