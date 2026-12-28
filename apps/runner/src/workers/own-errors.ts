type CompilerError = {id: string; message: string; location: {start: number}};

/** "No Main method": it has no place in the code, and our check code may be the one that brings Main. */
const noEntryPoint = 'CS5001';

/** Alone, Console is the one of the browser .NET build, which lacks the Write that our code gives to learners. */
const isOurWrite = ({id, message}: CompilerError) => id === 'CS0117' && message.startsWith("'Console' ") && message.endsWith("'Write'");

/**
 * Our code follows the learner's in one file, so an unclosed brace or comment swallows it, and the compiler then
 * complains about code the learner has never seen. When that may have happened, the learner's code is compiled alone,
 * and its errors replace the others. `offset` is where the learner's code starts in the file that had the error.
 */
export async function findOwnErrors<T extends CompilerError>(
    errors: T[],
    source: string,
    offset: number,
    compileAlone: () => Promise<{errors: T[]; offset: number}>,
): Promise<{errors: T[]; offset: number}> {
    const isOurs = ({id, location: {start}}: T) =>
        id !== noEntryPoint && (start < offset || start >= offset + source.length);
    if (!errors.some(isOurs)) return {errors, offset};

    const alone = await compileAlone();
    const own = alone.errors.filter((error) => error.id !== noEntryPoint && !isOurWrite(error));
    // Code that is fine alone lacks what our check expects of it, for example the class Solution.
    return own.length ? {errors: own, offset: alone.offset} : {errors, offset};
}
