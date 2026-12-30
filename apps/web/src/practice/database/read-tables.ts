export interface Column {
    name: string;
    isKey: boolean;
    /** The table a foreign key points to. */
    target?: string;
    /** The database gives the numbers itself. */
    isCounted?: true;
    /** What an insert that leaves the column out puts there. */
    initial?: string;
}

export interface Table {
    name: string;
    columns: Column[];
    /** `null` is SQL NULL. */
    rows: (string | null)[][];
    /** How many rows a query fills in. They are too many to show. */
    filled?: number;
}

/** Splits by a separator that stands outside quotes and brackets. */
function splitOutside(text: string, separator: string): string[] {
    const parts = [''];
    let depth = 0;
    let quoted = false;
    for (const char of text) {
        if (char === "'") quoted = !quoted;
        if (!quoted && char === '(') depth++;
        if (!quoted && char === ')') depth--;
        if (char === separator && !quoted && depth === 0) parts.push('');
        else parts[parts.length - 1] += char;
    }
    return parts.map(part => part.trim()).filter(Boolean);
}

function readValue(text: string): string | null {
    if (/^NULL$/i.test(text)) return null;
    return text.startsWith("'") ? text.slice(1, -1).replaceAll("''", "'") : text;
}

function readColumns(body: string): Column[] {
    const parts = splitOutside(body, ',');
    const isRule = (part: string) => /^(PRIMARY KEY|FOREIGN KEY|UNIQUE|CHECK)\b/i.test(part);
    const sharedKey = parts.map(part => /^PRIMARY KEY\s*\((.+)\)/i.exec(part)?.[1].split(',')).find(Boolean) ?? [];
    return parts
        .filter(part => !isRule(part))
        .map(part => {
            const name = part.split(/\s/)[0];
            const initial = /\bDEFAULT ('(?:[^']|'')*'|[\w.]+\b)(?!\()/i.exec(part)?.[1];
            return {
                name,
                isKey: /\bPRIMARY KEY\b/i.test(part) || sharedKey.some(key => key.trim() === name),
                target: /\bREFERENCES\s+(\w+)/i.exec(part)?.[1],
                ...(/\bAS IDENTITY\b/i.test(part) && {isCounted: true as const}),
                ...(initial && {initial: readValue(initial) ?? undefined}),
            };
        });
}

/** Rights and statistics change nothing in the picture. */
const isBackground = (statement: string) => /^(CREATE ROLE|GRANT|ANALYZE)\b/i.test(statement);

/** Reads the `CREATE TABLE` and `INSERT` commands of a lesson. Anything else gives `null`: then the commands are shown. */
export function readTables(source: string): Table[] | null {
    const tables: Table[] = [];
    for (const statement of splitOutside(source, ';')) {
        if (isBackground(statement)) continue;
        const created = /^CREATE TABLE (\w+)\s*\(([\s\S]*)\)$/i.exec(statement);
        if (created) {
            tables.push({name: created[1], columns: readColumns(created[2]), rows: []});
            continue;
        }
        const [, copied, count] =
            /^INSERT INTO (\w+)\b[^']*?\bSELECT\b[\s\S]*\bgenerate_series\(1, (\d+)\)/i.exec(statement) ?? [];
        const target = tables.find(item => item.name === copied);
        if (target) {
            target.filled = Number(count);
            continue;
        }
        const [, name, given, values] =
            /^INSERT INTO (\w+)\s*(?:\(([^)]*)\))?\s*VALUES\s*([\s\S]*)$/i.exec(statement) ?? [];
        const table = tables.find(item => item.name === name);
        if (!table) return null;
        const names = given?.split(',').map(item => item.trim()) ?? table.columns.map(column => column.name);
        for (const row of splitOutside(values, ',')) {
            const cells = splitOutside(row.slice(1, -1), ',').map(readValue);
            if (cells.length !== names.length) return null;
            table.rows.push(
                table.columns.map(({name: column, isCounted, initial}) =>
                    names.includes(column)
                        ? cells[names.indexOf(column)]
                        : isCounted
                          ? String(table.rows.length + 1)
                          : (initial ?? null),
                ),
            );
        }
    }
    return tables.length ? tables : null;
}
