// Does the work of Unreal Header Tool for a lesson: reads UCLASS, UPROPERTY and the rest and writes *.generated.h.

export interface Source {
    name: string;
    text: string;
}
export interface HeaderError {
    file: string;
    line: number;
    message: string;
}
export interface Generated {
    /** `Door.generated.h` for every header with marks. */
    headers: Record<string, string>;
    /** Goes after all files of the program. */
    code: string;
    errors: HeaderError[];
}

interface Mark {
    kind: string;
    specifiers: string[];
    start: number;
    /** Where the marked declaration begins. */
    end: number;
}
interface Parameter {
    type: string;
    name: string;
}
interface EventFunction {
    kind: 'implementable' | 'native';
    returns: string;
    name: string;
    parameters: Parameter[];
    isConst: boolean;
}
interface Property {
    name: string;
    specifiers: string[];
}

/** Classes of the engine and their parents; the learner's classes join them while the files are read. */
export type Parents = Map<string, string>;

const propertySpecifiers =
    'EditAnywhere EditDefaultsOnly EditInstanceOnly VisibleAnywhere VisibleDefaultsOnly VisibleInstanceOnly BlueprintReadOnly BlueprintReadWrite BlueprintAssignable BlueprintCallable BlueprintGetter BlueprintSetter Category Transient SaveGame Config GlobalConfig Replicated ReplicatedUsing NotReplicated Instanced AdvancedDisplay SimpleDisplay Export Interp NoClear meta EditFixedSize AssetRegistrySearchable DuplicateTransient SkipSerialization NonTransactional'.split(
        ' ',
    );
const functionSpecifiers =
    'BlueprintCallable BlueprintPure BlueprintImplementableEvent BlueprintNativeEvent BlueprintAuthorityOnly BlueprintCosmetic CallInEditor Category Exec Server Client NetMulticast Reliable Unreliable WithValidation SealedEvent meta'.split(
        ' ',
    );

/** Hides comments and text in quotes; all places stay the same. */
function mask(text: string): string {
    return text.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"/g, part => part.replace(/[^\n]/g, ' '));
}

function closing(text: string, start: number, open: string, close: string): number {
    let depth = 0;
    for (let index = start; index < text.length; ++index) {
        if (text[index] === open) ++depth;
        else if (text[index] === close && --depth === 0) return index;
    }
    return -1;
}

/** Splits by commas outside brackets. */
function splitList(text: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let part = '';
    for (const letter of text) {
        if ('(<{['.includes(letter)) ++depth;
        if (')>}]'.includes(letter)) --depth;
        if (letter === ',' && depth === 0) {
            parts.push(part.trim());
            part = '';
        } else part += letter;
    }
    if (part.trim()) parts.push(part.trim());
    return parts;
}

function findMarks(clean: string, source: string, pattern: RegExp): Mark[] {
    const marks: Mark[] = [];
    for (const match of clean.matchAll(pattern)) {
        const open = match.index + match[0].length - 1;
        const close = closing(clean, open, '(', ')');
        if (close < 0) continue;
        marks.push({
            kind: match[1],
            specifiers: splitList(source.slice(open + 1, close)),
            start: match.index,
            end: close + 1,
        });
    }
    return marks;
}

const nameOf = (specifier: string) => specifier.split('=')[0].trim();
const categoryOf = (specifiers: string[]) => {
    const value = specifiers.find(item => nameOf(item) === 'Category')?.split('=')[1];
    return value?.trim().replace(/^"|"$/g, '') ?? '';
};

function parseParameters(text: string): Parameter[] {
    return splitList(text).map((part, index) => {
        const [, type, name] = /^([\s\S]*?[\s*&>])(\w+)$/.exec(part.replace(/=[\s\S]*$/, '').trim()) ?? ['', part, ''];
        return name ? {type: type.trim(), name} : {type: part, name: `Value${index}`};
    });
}

class HeaderTool {
    readonly errors: HeaderError[] = [];
    readonly headers: Record<string, string> = {};
    readonly code: string[] = [];
    private file: Source = {name: '', text: ''};
    private clean = '';
    private body: string[] = [];

    private readonly parents: Parents;

    constructor(parents: Parents) {
        this.parents = parents;
    }

    private fail(place: number, message: string): void {
        this.errors.push({file: this.file.name, line: this.lineOf(place), message});
    }

    private lineOf(place: number): number {
        return this.file.text.slice(0, place).split('\n').length;
    }

    read(file: Source): void {
        this.file = file;
        this.clean = mask(file.text);
        this.body = [];
        const marks = findMarks(this.clean, file.text, /\b(UCLASS|USTRUCT|UENUM|UINTERFACE)\s*\(/g);
        const id = `FID_${file.name.replace(/\W/g, '_')}`;
        const generated = `${file.name.replace(/\.\w+$/, '')}.generated.h`;
        if (marks.length) this.checkInclude(marks[0], generated);
        for (const mark of marks) {
            if (mark.kind === 'UENUM') this.readEnum(mark);
            else this.readClass(mark, id);
        }
        for (const match of this.clean.matchAll(/\bclass\s+(?:\w+_API\s+)?(I[A-Z]\w*)\s*\{/g))
            this.readInterface(match, id);
        // The build system of the engine defines STATION_API and the like: they matter only between modules.
        const modules = [...new Set(this.clean.match(/\b[A-Z]\w*_API\b/g))].map(name => `#define ${name}\n`);
        if (!file.name.endsWith('.h')) return;
        this.headers[generated] =
            `#pragma once\n#undef CURRENT_FILE_ID\n#define CURRENT_FILE_ID ${id}\n` +
            [...modules, ...this.body].join('');
    }

    private checkInclude(mark: Mark, generated: string): void {
        if (!this.file.name.endsWith('.h')) {
            this.fail(mark.start, `${mark.kind} живёт в заголовке: перенеси класс в файл .h.`);
            return;
        }
        const includes = [...this.file.text.matchAll(/^[ \t]*#[ \t]*include[ \t]*["<]([^">]+)[">]/gm)];
        const place = includes.findIndex(([, name]) => name === generated);
        if (place < 0)
            this.fail(
                mark.start,
                `Не хватает строки #include "${generated}": в ней код, который создаёт GENERATED_BODY().`,
            );
        else if (place < includes.length - 1)
            this.fail(
                includes[place + 1].index,
                `#include "${generated}" должен быть последним: после него других include быть не может.`,
            );
    }

    private readEnum(mark: Mark): void {
        const match = /^\s*enum\s+(?:class\s+)?(\w+)[^{;]*\{([^}]*)\}/.exec(this.clean.slice(mark.end));
        if (!match) return;
        const [, name, list] = match;
        const cases = splitList(list.replace(/UMETA\s*\([^)]*\)/g, ''))
            .map(item => item.split('=')[0].trim())
            .filter(Boolean);
        if (!name.startsWith('E')) this.fail(mark.end, `Имя перечисления начинается с E: E${name}.`);
        this.code.push(
            `template <> const TCHAR* ModelEnumName(${name} Value) {\n` +
                cases.map(item => `    if (Value == ${name}::${item}) return TEXT("${name}::${item}");\n`).join('') +
                `    return TEXT("");\n}\n`,
        );
    }

    private checkPrefix(place: number, name: string, parent: string, isStruct: boolean): void {
        let root = parent;
        while (this.parents.has(root) && root !== 'AActor' && root !== 'UObject')
            root = this.parents.get(root) as string;
        const expected = isStruct ? 'F' : root === 'AActor' ? 'A' : root === 'UObject' ? 'U' : name[0];
        if (name.startsWith(expected) && /^[A-Z]{2}/.test(name)) return;
        const base = /^[AUF][A-Z]/.test(name) ? name.slice(1) : name;
        this.fail(
            place,
            `Имя ${name} не по правилам Unreal: здесь нужна буква ${expected}, то есть ${expected}${base}.`,
        );
    }

    private readClass(mark: Mark, id: string): void {
        const rest = this.clean.slice(mark.end);
        const match =
            /^\s*(?:class|struct)\s+(?:\w+_API\s+)?(\w+)(?:\s+final)?\s*(?::\s*(?:public\s+)?(\w+)[^{;]*)?\{/.exec(
                rest,
            );
        if (!match) {
            this.fail(mark.start, `После ${mark.kind}() ожидается объявление класса.`);
            return;
        }
        const [head, name, parent = ''] = match;
        const isStruct = mark.kind === 'USTRUCT';
        const start = mark.end + head.length;
        const end = closing(this.clean, start - 1, '{', '}');
        const nameStart = mark.end + head.indexOf(name);
        if (!isStruct && !parent) {
            this.fail(
                nameStart,
                `У ${name} нет родителя. Выбери: AActor, UObject, UActorComponent или другой класс движка.`,
            );
            return;
        }
        this.checkPrefix(nameStart, name, parent, isStruct);
        this.parents.set(name, parent || 'struct');
        const body = this.clean.slice(start, end);
        const generated = /\bGENERATED(?:_\w+)?_BODY\s*\(\s*\)/.exec(body);
        if (!generated) {
            this.fail(nameStart, `В ${name} нет GENERATED_BODY(): без этой строки движок не узнает класс.`);
            return;
        }
        const line = this.lineOf(start + generated.index);
        const properties = this.readProperties(name, start, end);
        const {functions, events} = this.readFunctions(start, end);
        const add = properties.map(item => `Collector.Add(${item.name});`).join(' ');
        if (isStruct) {
            this.define(
                id,
                line,
                [
                    `template <typename C> void AddReferencedObjects(C& Collector) const { ${add} }`,
                    'using ThisStruct = ' + name + ';',
                ],
                'public:',
            );
            return;
        }
        const isInterface = mark.kind === 'UINTERFACE';
        this.define(
            id,
            line,
            [
                `using Super = ${parent};`,
                `using ThisClass = ${name};`,
                'static UClass* StaticClass();',
                'UClass* GetClass() const override { return StaticClass(); }',
                'static void DescribeClass(UClass& Class);',
                'void AddReferencedObjects(FReferenceCollector& Collector) const override;',
                ...(isInterface ? ['static bool IsImplementedBy(const UObject* Object);'] : []),
                ...events.filter(({kind}) => kind === 'native').map(event => this.declareNative(event)),
            ],
            'private:',
        );
        const isAbstract = mark.specifiers.some(item => nameOf(item) === 'Abstract');
        this.code.push(
            `UClass* ${name}::StaticClass() {\n` +
                `    static UClass Class(TEXT("${name}"), Super::StaticClass(), ${isAbstract ? '[]() -> UObject* { return nullptr; }' : `&ConstructObject<${name}>`}, &DescribeClass);\n` +
                `    return &Class;\n}\n` +
                `static const FClassRegistration Registered_${name}(&${name}::StaticClass);\n` +
                `void ${name}::DescribeClass(UClass& Class) {\n${properties.map(item => this.describe(name, item)).join('')}` +
                functions.map(item => `    Class.AddFunction(TEXT("${item}"));\n`).join('') +
                `}\n` +
                `void ${name}::AddReferencedObjects(FReferenceCollector& Collector) const { Super::AddReferencedObjects(Collector); ${add} }\n` +
                events.map(event => this.defineEvent(name, event)).join('') +
                (isInterface
                    ? `bool ${name}::IsImplementedBy(const UObject* Object) { return dynamic_cast<const I${name.slice(1)}*>(Object) != nullptr; }\n`
                    : ''),
        );
    }

    /** The second half of an interface: the class with I that the actors inherit. */
    private readInterface(match: RegExpExecArray, id: string): void {
        const [head, name] = match;
        const pair = `U${name.slice(1)}`;
        if (!this.parents.has(pair)) return;
        const start = match.index + head.length;
        const end = closing(this.clean, start - 1, '{', '}');
        const generated = /\bGENERATED(?:_\w+)?_BODY\s*\(\s*\)/.exec(this.clean.slice(start, end));
        if (!generated) {
            this.fail(match.index, `В ${name} нет GENERATED_BODY(): без этой строки движок не узнает интерфейс.`);
            return;
        }
        const {events} = this.readFunctions(start, end);
        this.define(
            id,
            this.lineOf(start + generated.index),
            [
                `using UClassType = ${pair};`,
                `virtual ~${name}() = default;`,
                ...events.map(event => this.declareNative(event, true)),
                ...events.map(
                    event =>
                        `static ${event.returns} Execute_${event.name}(${[`${event.isConst ? 'const ' : ''}UObject* Object`, ...event.parameters.map(({type, name}) => `${type} ${name}`)].join(', ')});`,
                ),
            ],
            'public:',
        );
        for (const event of events) {
            const names = event.parameters.map(item => item.name).join(', ');
            const list = event.parameters.map(({type, name}) => `${type} ${name}`).join(', ');
            const target = event.isConst ? `const ${name}` : name;
            this.code.push(
                `${event.returns} ${name}::${event.name}(${list})${event.isConst ? ' const' : ''} { Model::FailInterfaceCall("${event.name}"); }\n` +
                    `${event.returns} ${name}::Execute_${event.name}(${[`${event.isConst ? 'const ' : ''}UObject* Object`, ...(list ? [list] : [])].join(', ')}) {\n` +
                    `    auto* Target = dynamic_cast<${target}*>(Object);\n` +
                    `    check(Target != nullptr);\n    return Target->${event.name}_Implementation(${names});\n}\n`,
            );
        }
    }

    private define(id: string, line: number, parts: string[], access: string): void {
        this.body.push(`#define ${id}_${line}_GENERATED_BODY public: ${parts.join(' ')} ${access}\n`);
    }

    /** In a class the learner writes the body; an interface has an empty one. */
    private declareNative({returns, name, parameters, isConst}: EventFunction, hasBody = false): string {
        const list = parameters.map(({type, name}) => `${type} ${name}`).join(', ');
        return `virtual ${returns} ${name}_Implementation(${list})${isConst ? ' const' : ''}${!hasBody ? ';' : returns === 'void' ? ' {}' : ' { return {}; }'}`;
    }

    private defineEvent(owner: string, {kind, returns, name, parameters, isConst}: EventFunction): string {
        const list = parameters.map(({type, name}) => `${type} ${name}`).join(', ');
        const names = parameters.map(item => item.name).join(', ');
        const self = isConst ? `const_cast<${owner}*>(this)` : 'this';
        const ending =
            kind === 'native' ? `return ${name}_Implementation(${names});` : returns === 'void' ? '' : 'return {};';
        return (
            `${returns} ${owner}::${name}(${list})${isConst ? ' const' : ''} {\n` +
            `    if (Model::CallBlueprint(${self}, TEXT("${name}"))) return${returns === 'void' ? '' : ' {}'};\n    ${ending}\n}\n`
        );
    }

    private readProperties(owner: string, start: number, end: number): Property[] {
        const properties: Property[] = [];
        for (const mark of this.marksInside(/\b(UPROPERTY)\s*\(/g, start, end)) {
            this.checkSpecifiers(mark, propertySpecifiers);
            const declaration = /^\s*([^;{=]*?[\s*&>])(\w+)\s*(?:=[^;]*|\{[^;]*\})?;/.exec(
                this.clean.slice(mark.end, end),
            );
            if (!declaration) {
                this.fail(mark.start, 'После UPROPERTY() ожидается поле класса.');
                continue;
            }
            const [, type, name] = declaration;
            const has = (...names: string[]) => mark.specifiers.some(item => names.includes(nameOf(item)));
            const isOpen = this.accessAt(start, mark.start, owner) !== 'private';
            if (
                has('BlueprintReadWrite', 'BlueprintReadOnly') &&
                !isOpen &&
                !/AllowPrivateAccess/.test(mark.specifiers.join())
            )
                this.fail(
                    mark.start,
                    `${name} закрыто (private), а Blueprint просит к нему доступ. Перенеси поле в public или protected.`,
                );
            if (/^(?:std::|const\s|unsigned\b)/.test(type.trim()))
                this.fail(
                    mark.start,
                    `Движок не знает тип ${type.trim()}. В UPROPERTY кладут его типы: int32, FString, TArray и другие.`,
                );
            properties.push({name, specifiers: mark.specifiers});
        }
        return properties;
    }

    private readFunctions(start: number, end: number): {functions: string[]; events: EventFunction[]} {
        const functions: string[] = [];
        const events: EventFunction[] = [];
        for (const mark of this.marksInside(/\b(UFUNCTION)\s*\(/g, start, end)) {
            this.checkSpecifiers(mark, functionSpecifiers);
            const declaration =
                /^\s*((?:virtual\s+|static\s+|FORCEINLINE\s+|inline\s+)*)([\s\S]*?[\s*&>])(\w+)\s*\(/.exec(
                    this.clean.slice(mark.end, end),
                );
            if (!declaration) {
                this.fail(mark.start, 'После UFUNCTION() ожидается функция класса.');
                continue;
            }
            const [head, , returns, name] = declaration;
            const open = mark.end + head.length - 1;
            const close = closing(this.clean, open, '(', ')');
            functions.push(name);
            const has = (specifier: string) => mark.specifiers.some(item => nameOf(item) === specifier);
            const kind = has('BlueprintImplementableEvent')
                ? 'implementable'
                : has('BlueprintNativeEvent')
                  ? 'native'
                  : undefined;
            if (!kind) continue;
            const tail = /^\s*(const)?[^;{]*([;{])/.exec(this.clean.slice(close + 1, end));
            if (tail?.[2] === '{') {
                this.fail(
                    mark.start,
                    kind === 'native'
                        ? `Тело ${name} пишут в функции ${name}_Implementation, а здесь остаётся объявление.`
                        : `Тело ${name} делают в Blueprint, в C++ остаётся только объявление.`,
                );
                continue;
            }
            events.push({
                kind,
                returns: returns.trim(),
                name,
                parameters: parseParameters(this.file.text.slice(open + 1, close)),
                isConst: Boolean(tail?.[1]),
            });
        }
        return {functions, events};
    }

    private marksInside(pattern: RegExp, start: number, end: number): Mark[] {
        return findMarks(this.clean, this.file.text, pattern).filter(mark => mark.start >= start && mark.start < end);
    }

    private checkSpecifiers(mark: Mark, known: string[]): void {
        for (const specifier of mark.specifiers) {
            const name = nameOf(specifier);
            if (known.includes(name)) continue;
            const near = known.find(item => item.toLowerCase() === name.toLowerCase());
            this.fail(mark.start, `${mark.kind} не знает слова ${name}.${near ? ` Может быть, ${near}?` : ''}`);
        }
    }

    private accessAt(start: number, place: number, owner: string): string {
        const before = this.clean
            .slice(start, place)
            .match(/\b(public|protected|private)\s*:/g)
            ?.at(-1);
        return before?.replace(/\s*:$/, '') ?? (owner.startsWith('F') ? 'public' : 'private');
    }

    private describe(owner: string, {name, specifiers}: Property): string {
        const names = specifiers.map(nameOf);
        const panel = names.some(item => item.startsWith('Edit'))
            ? 'Editable'
            : names.some(item => item.startsWith('Visible'))
              ? 'Visible'
              : 'Hidden';
        const of = (object: string, isConst = false) =>
            `static_cast<${isConst ? 'const ' : ''}${owner}&>(${object}).${name}`;
        return (
            `    Class.AddProperty({FName(TEXT("${name}")), TEXT("${categoryOf(specifiers)}"), EPropertyPanel::${panel}, ${names.includes('Transient')},\n` +
            `        [](const UObject& Object) { return Model::ReadProperty(${of('Object', true)}); },\n` +
            `        [](UObject& Object, const FString& Text) { return Model::WriteProperty(Text, ${of('Object')}); },\n` +
            `        [](const UObject& From, UObject& To) { ${of('To')} = ${of('From', true)}; }});\n`
        );
    }

    result(): Generated {
        return {headers: this.headers, code: this.code.join('\n'), errors: this.errors};
    }
}

/** `engine` is the text of the model's headers: the tool learns the parents of its classes from there. */
export function readParents(engine: string): Parents {
    return new Map(
        [...engine.matchAll(/^class (\w+)\s*: public (\w+)/gm)].map(([, name, parent]) => [name, parent] as const),
    );
}

export function runHeaderTool(files: Source[], engineParents: Parents): Generated {
    const tool = new HeaderTool(new Map(engineParents));
    for (const file of files) tool.read(file);
    return tool.result();
}
