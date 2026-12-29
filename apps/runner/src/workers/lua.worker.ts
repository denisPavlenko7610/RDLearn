import {LuaFactory} from 'wasmoon';
import wasmUrl from 'wasmoon/dist/glue.wasm?url';
import {createLua} from './lua.ts';
import {startScriptWorker} from './script-worker';

const factory = new LuaFactory(new URL(wasmUrl, self.location.href).href);

startScriptWorker('Lua', factory.getLuaModule().then(() => createLua(factory)));
