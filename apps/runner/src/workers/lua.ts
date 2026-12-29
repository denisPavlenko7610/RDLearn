import type {LuaFactory} from 'wasmoon';
import type {Interpreter} from './script-worker.ts';

/** Lua 5.4 with the libraries that a lesson may use (ADR-023). Every run gets a new engine. */
export function createLua(factory: LuaFactory): Interpreter {
    return async (source, write) => {
        const engine = await factory.createEngine({injectObjects: false, enableProxy: false, traceAllocations: true});
        try {
            engine.global.setMemoryMax(32 * 1024 * 1024);
            engine.global.set('source', source);
            engine.global.set('write', write);
            const status = engine.doStringSync(`
                local env = {
                    assert = assert, error = error, ipairs = ipairs, next = next, pairs = pairs,
                    pcall = pcall, select = select, tonumber = tonumber, tostring = tostring, type = type,
                    math = math, string = string, table = table, utf8 = utf8,
                }
                local emit = write
                function env.print(...)
                    local args = {}
                    for i = 1, select("#", ...) do args[i] = tostring(select(i, ...)) end
                    emit(table.concat(args, "\\t"))
                end
                local chunk, message = load(source, "@lesson.lua", "t", env)
                if not chunk then return "compile-error" .. message end
                local ok, failure = pcall(chunk)
                if not ok then return "runtime-error" .. (type(failure) == "string" and failure or "Ошибка Lua") end
                return "completed"
            `) as string;
            if (status === 'completed') return {outcome: 'completed'};
            const outcome = status.startsWith('compile-error') ? 'compile-error' : 'runtime-error';
            return {outcome, message: status.slice(outcome.length)};
        } finally {
            engine.global.close();
        }
    };
}
