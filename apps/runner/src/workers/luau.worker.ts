import {CompileError, LuauState} from 'luau-web';
import {startScriptWorker, type Interpreter} from './script-worker';

const run: Interpreter = async (source, write) => {
    const state = await LuauState.createAsync({print: (...values: unknown[]) => write(values.map(value => value == null ? 'nil' : String(value)).join('\t'))});
    try {
        const chunk = state.loadstring(source, '@lesson.luau', true);
        await chunk();
        return {outcome: 'completed'};
    } catch (error) {
        return {outcome: error instanceof CompileError ? 'compile-error' : 'runtime-error', message: String(error)};
    } finally {
        state.destroy();
    }
};

startScriptWorker('Luau', LuauState.createAsync().then(state => {
    state.destroy();
    return run;
}));
