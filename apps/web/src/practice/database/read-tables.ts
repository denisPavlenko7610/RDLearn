export interface Column {
    name: string;
    isKey: boolean;
    /** The table a foreign key points to. */
    target?: string;
}

export interface Table {
    name: string;
    columns: Column[];
    /** `null` is SQL NULL. */
    rows: (string | null)[][];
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

function readColumns(body: string): Column[] {
    const parts = splitOutside(body, ',');
    const isRule = (part: string) => /^(PRIMARY KEY|FOREIGN KEY|UNIQUE|CHECK)\b/i.test(part);
    const sharedKey = parts.map(part => /^PRIMARY KEY\s*\((.+)\)/i.exec(part)?.[1].split(',')).find(Boolean) ?? [];
    return parts
        .filter(part => !isRule(part))
        .map(part => {
            const name = part.split(/\s/)[0];
            return {
                name,
                isKey: /\bPRIMARY KEY\b/i.test(part) || sharedKey.some(key => key.trim() === name),
                target: /\bREFERENCES\s+(\w+)/i.exec(part)?.[1],
            };
        });
}

function readValue(text: string): string | null {
    if (/^NULL$/i.test(text)) return null;
    return text.startsWith("'") ? text.slice(1, -1).replaceAll("''", "'") : text;
}

/** Reads the `CREATE TABLE` and `INSERT` commands of a lesson. Anything else gives `null`: then the commands are shown. */
export function readTables(source: string): Table[] | null {
    const tables: Table[] = [];
    for (const statement of splitOutside(source, ';')) {
        const created = /^CREATE TABLE (\w+)\s*\(([\s\S]*)\)$/i.exec(statement);
        if (created) {
            tables.push({name: created[1], columns: readColumns(created[2]), rows: []});
            continue;
        }
        const [, name, values] = /^INSERT INTO (\w+)\s+VALUES\s*([\s\S]*)$/i.exec(statement) ?? [];
        const table = tables.find(item => item.name === name);
        if (!table) return null;
        for (const row of splitOutside(values, ',')) {
            const cells = splitOutside(row.slice(1, -1), ',').map(readValue);
            if (cells.length !== table.columns.length) return null;
            table.rows.push(cells);
        }
    }
    return tables.length ? tables : null;
}
