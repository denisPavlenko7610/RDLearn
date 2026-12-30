import type {RunnerLanguage} from '../../../../../packages/runner-protocol/languages.ts';

const separator = ' | ';

/** Pads the columns of SQL results so that they stand under each other. The lines keep their numbers. */
export function alignOutput(output: string, language: RunnerLanguage): string {
    if (language !== 'sql' && language !== 'postgres') return output;
    return output
        .split('\n\n')
        .map(table => {
            const rows = table.split('\n').map(row => row.split(separator));
            const widths = (rows[0] ?? []).map((_, column) => Math.max(...rows.map(row => row[column]?.length ?? 0)));
            return rows
                .map(row =>
                    // A value with the separator inside would shift the columns; such a row stays as it is.
                    row.length === widths.length
                        ? row
                              .map((cell, column) => cell.padEnd(widths[column]))
                              .join(separator)
                              .trimEnd()
                        : row.join(separator),
                )
                .join('\n');
        })
        .join('\n\n');
}
