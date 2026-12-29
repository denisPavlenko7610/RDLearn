# Срезы памяти: Span<T>

Буфер измерений приходит одним массивом. Одному обработчику нужен участок для немедленной правки, другому — снимок для
отчёта. От способа передать участок зависит, увидят ли они последующие изменения.

## Архив Горизонта

Контроллер перезаписывает буфер после каждого опроса. Рен сверяет журнал с сохранённой сводкой и находит в ней показания
уже следующей серии.

## Представление и копия

`Span<T>` представляет непрерывный участок памяти. `AsSpan(start, length)` создаёт представление над массивом без
копирования элементов. Второй аргумент — число элементов. При записи через представление меняется исходный массив.

Срез массива через диапазон `array[start..end]` создаёт массив с копией элементов. Правая граница `end` исключается. Для
массива ссылок копируются сами ссылки, поэтому срез по-прежнему может указывать на те же объекты.

```csharp run
int[] readings = { 99, 7, 12, 42 };
Span<int> view = readings.AsSpan(1, 2);
int[] snapshot = readings[1..3];

view[0] = 0;
Console.WriteLine(readings[1]);
Console.WriteLine(snapshot[0]);
```

```text output
0
7
```

## Контракт чтения

Метод, который только читает, может принять `ReadOnlySpan<T>`. Он не сможет записать элемент через этот параметр. Если
другой код перезапишет тот же буфер, представление увидит новые данные. Для отчёта, который должен пережить следующую
перезапись, сделай копию перед передачей.

`Span<T>` и `ReadOnlySpan<T>` — виды `ref struct`. Их нельзя хранить в поле обычного класса или держать живыми через
`await`. При этом данные представления вполне могут находиться в массиве в куче: ограничение относится к сроку жизни
представления. Для хранения представления через `await` существует `Memory<T>` или `ReadOnlyMemory<T>`, но договор о
сроке жизни буфера всё равно нужен.

```csharp run
int[] readings = { 7, 12 };
ReadOnlySpan<int> last = readings.AsSpan(1, 1);
ReadOnlySpan<int> empty = readings.AsSpan(readings.Length, 0);
readings[1] = 8;
Console.WriteLine(Sum(last));
Console.WriteLine(Sum(empty));

static int Sum(ReadOnlySpan<int> values)
{
    int total = 0;
    foreach (int value in values)
        total += value;
    return total;
}
```

```text output
8
0
```

```quiz csa-q-010
Свежие показания перезаписывают массив. Чем зафиксировать текущие значения int для отчёта?
- [ ] Сохранить ReadOnlySpan<int>: он запретит перезапись исходного массива.
- [x] Сделать отдельную копию выбранного участка.
- [ ] Создать ещё одно представление того же участка.
> Два представления читают один буфер. Копия значений сохраняет снимок.
```

```compare csharp
int[] readings = { 10, 20, 30 };
Span<int> window = readings.AsSpan(1, 2);
window[0] = 99;
=== python
from array import array
readings = array("i", [10, 20, 30])
window = memoryview(readings)[1:3]
window[0] = 99
> Окно C# разделяет память с исходным массивом. Запись в `window[0]` меняет `readings[1]` на 99.
=== javascript
const readings = new Int32Array([10, 20, 30]);
const window = readings.subarray(1, 3);
window[0] = 99;
> У `subarray` вторая граница исключается. C# `AsSpan` принимает начальный индекс и длину.
=== typescript
const readings = new Int32Array([10, 20, 30]);
const window: Int32Array = readings.subarray(1, 3);
window[0] = 99;
> Как и `Span<int>`, `subarray` разделяет буфер с исходными данными. В C# второй аргумент означает длину.
=== java
var readings = java.nio.IntBuffer.wrap(new int[] {10, 20, 30});
var window = readings.slice(1, 2);
window.put(0, 99);
> Окно C# разделяет память с исходным массивом. Запись в `window[0]` меняет `readings[1]` на 99.
=== cpp
int readings[] = {10, 20, 30};
auto window = std::span<int>(readings).subspan(1, 2);
window[0] = 99;
> Окно C# разделяет память с исходным массивом. Запись в `window[0]` меняет `readings[1]` на 99.
=== c
int readings[] = {10, 20, 30};
int *window = readings + 1;
window[0] = 99;
> Указатель C здесь не хранит длину окна. C# `Span<int>` хранит длину и проверяет индекс.
=== php
$readings = [10, 20, 30];
$second =& $readings[1];
$second = 99;
> В PHP здесь берётся ссылка на один элемент. C# `Span<int>` представляет целый диапазон с длиной.
=== go
readings := []int{10, 20, 30}
window := readings[1:3]
window[0] = 99
> Окно C# разделяет память с исходным массивом. Запись в `window[0]` меняет `readings[1]` на 99.
=== kotlin
val readings = java.nio.IntBuffer.wrap(intArrayOf(10, 20, 30))
val window = readings.slice(1, 2)
window.put(0, 99)
> Окно C# разделяет память с исходным массивом. Запись в `window[0]` меняет `readings[1]` на 99.
=== swift
var readings = [10, 20, 30]
readings.withUnsafeMutableBufferPointer { buffer in
    var window = buffer[1..<3]
    window[1] = 99
}
> Swift здесь сохраняет индексы исходного диапазона. Индексирование нового `Span<int>` начинается с нуля.
=== rust
let mut readings = [10, 20, 30];
let window = &mut readings[1..3];
window[0] = 99;
> Окно C# разделяет память с исходным массивом. Запись в `window[0]` меняет `readings[1]` на 99.
```

## Цена выбора

Представление создаётся без выделения нового массива и без обхода элементов. Копия требует памяти и времени
пропорционально длине участка, зато отделяет его значения от следующих записей. Два примера выше проверяют поведение, а
для вывода о скорости нужно отдельно измерить одинаковую работу на реальном размере буфера.