/** Columns under their names, three spaces apart, as Docker prints them. */
export function showTable(head: string[], rows: string[][]): string {
    const widths = head.map((name, index) => Math.max(name.length, ...rows.map(row => row[index].length)));
    return [head, ...rows]
        .map(
            row =>
                `${row
                    .map((cell, index) => cell.padEnd(widths[index]))
                    .join('   ')
                    .trimEnd()}\n`,
        )
        .join('');
}
