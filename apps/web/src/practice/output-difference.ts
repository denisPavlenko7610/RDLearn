export type OutputDifferenceHint = 'case' | 'extra-space' | 'missing-space' | 'spacing';

export interface OutputDifference {
    line: number;
    hints: OutputDifferenceHint[];
}

export interface OutputDisplayLine {
    text: string;
    different: boolean;
}

const normalizeNewlines = (value: string) => value.replace(/\r\n/g, '\n');
const removeHorizontalWhitespace = (value: string) => value.replace(/[ \t]/g, '');
const countHorizontalWhitespace = (value: string) => value.match(/[ \t]/g)?.length ?? 0;

export function makeWhitespaceVisible(value: string): string {
    return value.replace(/ /g, '·').replace(/\t/g, '→');
}

export function displayOutputLines(
    value: string,
    differenceLine: number | undefined,
    emptyLabel?: string,
    showWhitespace = false,
): OutputDisplayLine[] {
    const displayValue =
        value === '' && emptyLabel ? emptyLabel : showWhitespace ? makeWhitespaceVisible(value) : value;
    return normalizeNewlines(displayValue)
        .split('\n')
        .map((text, index) => {
            const different = index + 1 === differenceLine;
            return {text: text || (different ? '\u00a0' : ''), different};
        });
}

export function findOutputDifference(expected: string, actual: string): OutputDifference | null {
    const expectedLines = normalizeNewlines(expected).split('\n');
    const actualLines = normalizeNewlines(actual).split('\n');
    const lineCount = Math.max(expectedLines.length, actualLines.length);

    for (let index = 0; index < lineCount; index++) {
        const expectedLine = expectedLines[index];
        const actualLine = actualLines[index];
        if (expectedLine === actualLine) continue;

        const hints: OutputDifferenceHint[] = [];
        if (expectedLine !== undefined && actualLine !== undefined) {
            const expectedWithoutWhitespace = removeHorizontalWhitespace(expectedLine);
            const actualWithoutWhitespace = removeHorizontalWhitespace(actualLine);
            const sameIgnoringCaseAndSpacing =
                expectedWithoutWhitespace.toLowerCase() === actualWithoutWhitespace.toLowerCase();

            if (sameIgnoringCaseAndSpacing && expectedWithoutWhitespace !== actualWithoutWhitespace) {
                hints.push('case');
            }

            if (sameIgnoringCaseAndSpacing && expectedLine.toLowerCase() !== actualLine.toLowerCase()) {
                const expectedWhitespace = countHorizontalWhitespace(expectedLine);
                const actualWhitespace = countHorizontalWhitespace(actualLine);
                if (actualWhitespace > expectedWhitespace) hints.push('extra-space');
                else if (expectedWhitespace > actualWhitespace) hints.push('missing-space');
                else hints.push('spacing');
            }
        }

        return {line: index + 1, hints};
    }

    return null;
}
