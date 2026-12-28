Все `.dll` этой папки, `dotnet.native.wasm` и `dotnet.native.js` без изменений из NuGet-пакета
[Microsoft.NETCore.App.Runtime.Mono.browser-wasm 10.0.0-preview.6.25358.103](https://www.nuget.org/packages/Microsoft.NETCore.App.Runtime.Mono.browser-wasm/10.0.0-preview.6.25358.103)
(`runtimes/browser-wasm/`), MIT.

Копии из `@wasmsharp/core` обрезаны, и без полных не компилируется ни один `async`-метод. Файлы меняются только вместе: нативный
рантайм собран под свой CoreLib, а обрезанный `System.Runtime.Numerics` не загружается рядом с полным (с ним `2.5` в коде
роняло среду). Ему нужны `System.Memory` и фасады `System.Runtime` и `System.Runtime.Intrinsics`, которых в списке WasmSharp нет.
Версия обязана совпадать с рантаймом `@wasmsharp/core`: после его обновления замените все файлы (проверяет
`test/full-runtime.test.mjs`).
