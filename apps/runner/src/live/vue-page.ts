import * as Vue from 'vue';
import {compileScript, compileStyle, compileTemplate, parse} from 'vue/compiler-sfc';
import {addBaseStyle} from './base-style.ts';
import {onClean} from './cleanup.ts';
import {splitFiles, type SourceFile} from './files.ts';
import {runFiles, toScript} from './modules.ts';
import {SourceError} from './source-error.ts';

type CompilerProblem = string | (Error & {loc?: {start?: {line: number}}});

function fail(problem: CompilerProblem, file: SourceFile): never {
    if (typeof problem === 'string') throw new SourceError(problem);
    const line = problem.loc?.start?.line;
    throw new SourceError(problem.message.split('\n')[0], line === undefined ? undefined : file.firstLine + line);
}

/** A single-file component becomes a module that exports the component. */
function compileComponent(file: SourceFile): string {
    if (!file.name.endsWith('.vue')) return toScript(file);
    const filename = file.name;
    const {descriptor, errors} = parse(file.source, {filename, sourceMap: false});
    if (errors.length) fail(errors[0], file);
    const id = `data-v-${filename.replace(/\W/g, '')}`;
    const scoped = descriptor.styles.some((style) => style.scoped);
    for (const style of descriptor.styles) {
        const element = document.createElement('style');
        element.textContent = compileStyle({source: style.content, filename, id, scoped: style.scoped}).code;
        document.head.append(element);
    }

    let code: string;
    if (descriptor.script || descriptor.scriptSetup) {
        try {
            const inlineTemplate = descriptor.scriptSetup !== null;
            code = compileScript(descriptor, {id, inlineTemplate, templateOptions: {scoped, id}}).content;
        } catch (error) {
            fail(error as Error, file);
        }
    } else {
        code = 'export default {};';
    }
    if (descriptor.template && !descriptor.scriptSetup) {
        const template = compileTemplate({source: descriptor.template.content, filename, id, scoped});
        if (template.errors.length) fail(template.errors[0] as CompilerProblem, file);
        code += `\n${template.code}`;
    }
    const finish = `\nif (exports.render) exports.default.render = exports.render;\nexports.default.__name ??= ${JSON.stringify(filename.replace('.vue', ''))};`;
    return toScript({...file, source: code}) + finish + (scoped ? `\nexports.default.__scopeId = ${JSON.stringify(id)};` : '');
}

/** Mounts the first file as the root component. */
export function showVue(source: string, onError: (error: unknown) => void) {
    addBaseStyle();
    const {default: App} = runFiles(splitFiles(source, 'App.vue'), compileComponent, {vue: Vue});
    const host = document.createElement('div');
    host.id = 'app';
    document.body.append(host);
    const app = Vue.createApp(App as Vue.Component);
    app.config.errorHandler = onError;
    onClean(() => app.unmount());
    app.mount(host);
}
