import {fileURLToPath} from 'node:url';
import type {Plugin} from 'vite';

export const fullRuntimeFiles = [
    'System.Private.CoreLib.dll',
    'dotnet.native.wasm',
    'dotnet.native.js',
    // The trimmed BigInteger does not load next to the full CoreLib, and Roslyn needs it for every `2.5` in the code.
    'System.Runtime.Numerics.dll',
    'System.Memory.dll',
];

export const fullRuntimePath = (name: string) =>
    fileURLToPath(new URL(`./vendor/dotnet-browser-wasm/${name}`, import.meta.url));

// The full assemblies refer to these facades; the trimmed ones did not, so WasmSharp does not list them.
export const addedAssemblies = ['System.Runtime.dll', 'System.Runtime.Intrinsics.dll'];
const assemblyList = '"assembly": [';

/**
 * WasmSharp ships a trimmed CoreLib and both compiles against it and runs on it. Members that WasmSharp itself never
 * calls are missing, among them everything the compiler needs for `async`. The native runtime is relinked for that
 * CoreLib, so these files of the same runtime build are replaced together (vendor/dotnet-browser-wasm).
 */
export function fullRuntime(): Plugin {
    return {
        name: 'rdlearn-full-runtime',
        enforce: 'pre',
        resolveId(source, importer) {
            const name = source.slice(2);
            if (source.startsWith('./') && fullRuntimeFiles.includes(name) && importer?.includes('@wasmsharp/core/')) {
                return fullRuntimePath(name);
            }
        },
        transform(code, id) {
            if (!id.split('?')[0].endsWith('@wasmsharp/core/dotnet.js')) return;
            if (!code.includes(assemblyList)) throw new Error(`No ${assemblyList} in ${id}`);
            const entries = addedAssemblies.map((name, index) =>
                `{"virtualPath": "${name}", "name": "${name}", "resolvedUrl": __rdlearnFacade${index}},`);
            const imports = addedAssemblies.map((name, index) =>
                `import __rdlearnFacade${index} from ${JSON.stringify(fullRuntimePath(name).replaceAll('\\', '/'))};`);
            // The imports go last so that no line of the file moves.
            const patched = code.replace(assemblyList, assemblyList + entries.join(''));
            return {code: `${patched}\n${imports.join('\n')}\n`, map: null};
        },
    };
}
