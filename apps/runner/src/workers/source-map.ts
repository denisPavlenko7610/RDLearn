const digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

type Segment = {column: number; sourceLine: number; sourceColumn: number};
export type Place = {line: number; column: number};

function decodeNumbers(text: string): number[] {
    const numbers: number[] = [];
    let value = 0;
    let shift = 0;
    for (const character of text) {
        const digit = digits.indexOf(character);
        value += (digit & 31) << shift;
        shift += 5;
        if (digit & 32) continue;
        numbers.push(value & 1 ? -(value >> 1) : value >> 1);
        value = 0;
        shift = 0;
    }
    return numbers;
}

/** Finds the place in the learner's code by the place in the compiled one; lines and columns start with 1. */
export function readSourceMap(mappings: string): (place: Place) => Place {
    let sourceLine = 0;
    let sourceColumn = 0;
    const lines = mappings.split(';').map(line => {
        let column = 0;
        return line
            .split(',')
            .filter(Boolean)
            .map((segment): Segment => {
                const [columnStep, , lineStep = 0, sourceColumnStep = 0] = decodeNumbers(segment);
                column += columnStep;
                sourceLine += lineStep;
                sourceColumn += sourceColumnStep;
                return {column, sourceLine, sourceColumn};
            });
    });
    return place => {
        const segments = lines[place.line - 1] ?? [];
        const found = segments.findLast(({column}) => column < place.column) ?? segments[0];
        return found ? {line: found.sourceLine + 1, column: found.sourceColumn + 1} : place;
    };
}
