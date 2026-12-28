/**
 * WasmSharp always passes the string[] argument to the entry point, so `static void Main()` never starts:
 * reflection rejects the call before any code of the program runs. A program's own exception of the same type
 * arrives wrapped in TargetInvocationException.
 */
export const isEntryPointNotStarted = (stderr: string | null) =>
    stderr?.startsWith('System.Reflection.TargetParameterCountException') === true;

/**
 * Copies of the code, each with one `Main()` given a parameter. The text alone does not tell which one is the entry
 * point (comments, strings, other classes), so the caller runs each copy that compiles until one starts.
 * `params` keeps calls of `Main()` valid, and the line numbers stay the same.
 */
export function withMainParameter(source: string): string[] {
    return Array.from(source.matchAll(/\bMain\s*\(/g))
        .map((match) => match.index + match[0].length)
        .filter((at) => /^\s*\)/.test(source.slice(at)))
        .map((at) => `${source.slice(0, at)}params string[] __RDLearnargs${source.slice(at)}`);
}
