import {messages} from '../../locales/index.ts';

const texts = messages.practice.compileErrors;

// Names, types and operators are read from Roslyn's own message; a message of another shape stays unexplained.
const explainers: Readonly<Record<string, [pattern: RegExp, explain: (...parts: string[]) => string]>> = {
    CS0019: [/^Operator '(.+?)' cannot be applied to operands of type '(.+?)' and '(.+?)'/, texts.CS0019],
    CS0029: [/^Cannot implicitly convert type '(.+?)' to '(.+?)'/, texts.CS0029],
    CS0103: [/^The name '(.+?)' does not exist/, texts.CS0103],
    CS0128: [/^A local variable or function named '(.+?)' is already defined/, texts.CS0128],
    CS0165: [/^Use of unassigned local variable '(.+?)'/, texts.CS0165],
    CS1002: [/^; expected/, texts.CS1002],
    // Without a `;` after a declaration, the compiler reads the next line as one more variable of the same list.
    CS1003: [/^Syntax error, ',' expected/, texts.CS1003],
    CS1026: [/^\) expected/, texts.CS1026],
    CS1513: [/^\} expected/, texts.CS1513],
};

/** Explains a frequent C# compiler error in plain words, or returns null for any other one. */
export function explainCompileError({id, message}: {id: string; message: string}): string | null {
    if (!Object.hasOwn(explainers, id)) return null;
    const [pattern, explain] = explainers[id];
    const match = pattern.exec(message);
    return match && explain(...match.slice(1));
}
