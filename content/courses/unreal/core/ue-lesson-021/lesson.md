# Числа в таблицах

Сто предметов, у каждого имя, цена и вес. Если писать их в коде, любая правка цены ждёт программиста. Данным место в **таблице**: её правит дизайнер, хоть из Excel.

## Архив Горизонта

Цены в лавке Зои были выбиты на камне. Чтобы сделать скидку, звали каменщика. Каменщик стоил дороже скидки. Потом кто-то принёс мел и доску. Каменщик теперь пишет стихи.

## DataTable

```cpp run
// Item.h
#pragma once
#include "CoreMinimal.h"
#include "Engine/DataTable.h"
#include "Item.generated.h"

USTRUCT(BlueprintType)
struct FItemRow : public FTableRowBase {
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    FText Title;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    int32 Price = 0;
};

// Level.cpp
#include "Item.h"

UDataTable* MakeTable() {
    UDataTable* Table = NewObject<UDataTable>();
    FItemRow Pie;
    Pie.Title = LOCTEXT("Pie", "Пирожок");
    Pie.Price = 35;
    Table->AddRow(TEXT("Pie"), Pie);
    return Table;
}

void PlayLevel(UWorld* World) {
    const UDataTable* Items = MakeTable();
    if (const FItemRow* Pie = Items->FindRow<FItemRow>(TEXT("Pie"), TEXT("лавка"))) {
        UE_LOG(LogTemp, Log, TEXT("%s: %d"), *Pie->Title.ToString(), Pie->Price);
    }
    const FItemRow* Elephant = Items->FindRow<FItemRow>(TEXT("Elephant"), TEXT("лавка"));
    UE_LOG(LogTemp, Log, TEXT("Слон есть: %d"), Elephant != nullptr);
}
```

```text output
LogTemp: Пирожок: 35
LogDataTable: Warning: row 'Elephant' not found. Context: лавка
LogTemp: Слон есть: 0
```

- Строка таблицы это структура от **`FTableRowBase`**. Одно поле, один столбец.
- **`FindRow`** ищет по имени строки и возвращает указатель или `nullptr`. Второй текст попадёт в предупреждение, чтобы было видно, кто искал.
- В проекте таблицу создают в редакторе: **Miscellaneous → Data Table**, а в коде держат на неё поле.

```quiz ue-q-211
Дизайнер переименовал строку `Pie` в `Pirozhok`. Что будет с кодом?
- [ ] Не соберётся
- [x] `FindRow` вернёт `nullptr` и напишет предупреждение в журнал
- [ ] Движок сам исправит имя в коде
> Имя строки это договор. Поэтому имена в код лучше не вписывать, а давать выбрать в редакторе: для этого есть `FDataTableRowHandle`.
```

## DataAsset: каждому предмету свой файл

Таблица хороша, когда всё одинаковое. А если у меча своя модель, звук и умение, удобнее **`UPrimaryDataAsset`**: один файл на один предмет.

```cpp run
// Weapon.h
#pragma once
#include "CoreMinimal.h"
#include "Engine/DataAsset.h"
#include "GameFramework/Actor.h"
#include "Weapon.generated.h"

UCLASS(BlueprintType)
class UWeaponData : public UPrimaryDataAsset {
    GENERATED_BODY()

public:
    UPROPERTY(EditDefaultsOnly)
    FText Title;

    UPROPERTY(EditDefaultsOnly)
    int32 Damage = 10;
};

UCLASS()
class AWeapon : public AActor {
    GENERATED_BODY()

public:
    UPROPERTY(EditAnywhere)
    TObjectPtr<UWeaponData> Data;

    void Hit() const {
        if (Data) UE_LOG(LogTemp, Log, TEXT("%s бьёт на %d"), *Data->Title.ToString(), Data->Damage);
    }
};

// Level.cpp
#include "Weapon.h"

void PlayLevel(UWorld* World) {
    UWeaponData* Slipper = NewObject<UWeaponData>();
    Slipper->Title = LOCTEXT("Slipper", "Тапок");
    Slipper->Damage = 3;

    AWeapon* First = World->SpawnActor<AWeapon>();
    AWeapon* Second = World->SpawnActor<AWeapon>();
    First->Data = Slipper;
    Second->Data = Slipper;
    First->Hit();
    Second->Hit();
}
```

```text output
LogTemp: Тапок бьёт на 3
LogTemp: Тапок бьёт на 3
```

Два тапка, один файл с числами. Поправил файл, и изменились все тапки на всех уровнях. Паттерн с таким приёмом называется **Легковес**.

```bug ue-q-212
Урон упал у всех мечей в игре сразу. Какая строка виновата?
---
void AWeapon::Rust() {
    Rusty = true;
    Data->Damage -= 1; <-
    UE_LOG(LogTemp, Log, TEXT("ржавеет"));
}
> `Data` общий для всех. Личное состояние меча держат в самом мече, а файл с данными во время игры только читают.
```

```pairs ue-q-213
Куда положить
цены ста товаров = DataTable
оружие со своей моделью и звуком = DataAsset
сила тяжести и язык по умолчанию = Project Settings и ini
сколько монет у игрока сейчас = SaveGame и поле в игре
> Первые три это настройки: их пишут люди. Последнее пишет сама игра.
```

```compare unreal
const FItemRow* Pie = Items->FindRow<FItemRow>(TEXT("Pie"), TEXT("лавка"));
=== unity
[CreateAssetMenu]
public class Weapon : ScriptableObject { public int damage; }
> `ScriptableObject` это прямой родственник DataAsset. Таблиц из коробки нет.
=== godot
class_name Weapon extends Resource
@export var damage := 10
> `Resource` хранят в файлах `.tres`.
=== roblox
return { Tea = {price = 20}, Pie = {price = 35} }
> Таблица в `ModuleScript`.
```

```work
Мягкие ссылки
Поле `TObjectPtr<UTexture2D>` в таблице грузит картинку сразу. Сто строк, сто картинок в памяти, хотя игрок смотрит на одну. Поэтому пишут **`TSoftObjectPtr`**: он помнит только путь, а грузят по требованию, без рывка, через `StreamableManager`.
```

## Что запомнить

- Одинаковые строки в таблицу, сложные предметы в DataAsset.
- `FindRow` может вернуть `nullptr`.
- Файл с данными во время игры только читают.
