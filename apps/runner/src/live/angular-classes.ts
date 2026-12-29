import {parse, type ParserOptions} from '@babel/parser';
import type {
    CallExpression,
    Class,
    ClassProperty,
    Decorator,
    Expression,
    Identifier,
    Node,
    StringLiteral,
} from '@babel/types';
import type {SourceFile} from './files.ts';
import {SourceError} from './source-error.ts';

const options: ParserOptions = {sourceType: 'module', plugins: ['typescript', 'decorators']};
const queries: Readonly<Record<string, string>> = {
    viewChild: 'ViewChild',
    viewChildren: 'ViewChildren',
    contentChild: 'ContentChild',
    contentChildren: 'ContentChildren',
};

type Edit = {start: number; end: number; text: string};

const isNode = (value: unknown): value is Node =>
    typeof value === 'object' && value !== null && typeof (value as {type?: unknown}).type === 'string';

function visitClasses(node: Node, visit: (found: Class) => void) {
    if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') visit(node);
    for (const value of Object.values(node)) {
        for (const child of Array.isArray(value) ? value : [value]) if (isNode(child)) visitClasses(child, visit);
    }
}

/** `input()` and `input.required()` are the same function for Angular. */
function readCall(
    value: Expression | null | undefined,
): {name: string; required: boolean; call: CallExpression} | undefined {
    if (value?.type !== 'CallExpression') return undefined;
    const {callee} = value;
    if (callee.type === 'Identifier') return {name: callee.name, required: false, call: value};
    if (callee.type !== 'MemberExpression' || callee.object.type !== 'Identifier') return undefined;
    return (callee.property as Identifier).name === 'required'
        ? {name: callee.object.name, required: true, call: value}
        : undefined;
}

function readAlias({arguments: args}: CallExpression): string | undefined {
    const last = args.at(-1);
    if (last?.type !== 'ObjectExpression') return undefined;
    for (const property of last.properties) {
        if (property.type !== 'ObjectProperty' || (property.key as Identifier).name !== 'alias') continue;
        return (property.value as StringLiteral).value;
    }
    return undefined;
}

/**
 * The Angular CLI tells the compiler which fields are inputs, outputs and queries. In the browser nobody does it, so the
 * fields are listed here in the form that the runtime compiler reads.
 */
function describeField(field: ClassProperty, textOf: (node: Node) => string): string[] {
    const found = readCall(field.value);
    if (!found || field.key.type !== 'Identifier') return [];
    const {name, required, call} = found;
    const alias = JSON.stringify(readAlias(call) ?? field.key.name);
    const input = `{type: ng.Input, args: [{isSignal: true, alias: ${alias}, required: ${required}, transform: undefined}]}`;
    if (name === 'input') return [input];
    if (name === 'output') return [`{type: ng.Output, args: [${alias}]}`];
    if (name === 'model') return [input, `{type: ng.Output, args: [${alias} + 'Change']}`];
    if (!Object.hasOwn(queries, name)) return [];
    const [locator, extra] = call.arguments;
    const settings = extra ? `...${textOf(extra)}, ` : '';
    return [`{type: ng.${queries[name]}, args: [${textOf(locator)}, {${settings}isSignal: true}]}`];
}

/** Turns decorators into plain calls after the class. Every line stays where it was. */
export function compileDecorators({source, firstLine}: SourceFile): string {
    let program;
    try {
        ({program} = parse(source, options));
    } catch (error) {
        const {message, loc} = error as Error & {loc?: {line: number}};
        throw new SourceError(message.replace(/\s*\(\d+:\d+\)$/, ''), loc && firstLine + loc.line);
    }
    const textOf = (node: Node) => source.slice(node.start!, node.end!);
    const callOf = ({expression}: Decorator) => textOf(expression);
    const edits: Edit[] = [];
    let count = 0;

    visitClasses(program, found => {
        const fields: string[] = [];
        for (const member of found.body.body) {
            const decorators = ('decorators' in member && member.decorators) || [];
            const described = member.type === 'ClassProperty' ? describeField(member, textOf) : [];
            for (const decorator of decorators) {
                const {expression} = decorator;
                if (expression.type === 'CallExpression') {
                    const args = expression.arguments.map(textOf).join(', ');
                    described.push(`{type: ${textOf(expression.callee)}, args: [${args}]}`);
                }
                edits.push({start: decorator.start!, end: decorator.end!, text: keepLines(textOf(decorator))});
            }
            const key = 'key' in member && member.key.type === 'Identifier' ? member.key.name : undefined;
            if (key && described.length) fields.push(`${key}: [${described.join(', ')}]`);
        }
        const {decorators, id, body} = found;
        if (!decorators?.length || !id) return;
        const names = decorators.map(decorator => {
            const name = `decorator${++count}`;
            edits.push({start: decorator.start!, end: decorator.end!, text: `const ${name} = ${callOf(decorator)};`});
            return name;
        });
        if (fields.length) {
            const end = body.end! - 1;
            edits.push({start: end, end, text: `static propDecorators = {${fields.join(', ')}};`});
        }
        const calls = names.toReversed().map(name => `${name}(${id.name});`);
        edits.push({start: body.end!, end: body.end!, text: `;${calls.join('')}`});
    });

    let result = '';
    let position = 0;
    for (const {start, end, text} of edits.sort((a, b) => a.start - b.start)) {
        result += source.slice(position, start) + text;
        position = end;
    }
    return `import * as ng from '@angular/core';${result}${source.slice(position)}`;
}

const keepLines = (text: string) => text.replace(/[^\n]/g, '');
