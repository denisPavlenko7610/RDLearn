import type {DataRow} from '../../components/data-table/DataTable';

/** Parsers of the `join` and `query` lesson blocks: small tables that show what a SQL command does to rows. */

export interface SmallTable {
    name: string;
    columns: string[];
    rows: (string | null)[][];
}

const readCells = (line: string) => line.split('|').map(cell => cell.trim());
const readNull = (cell: string) => (cell === 'NULL' ? null : cell);

export interface JoinPicture {
    left: SmallTable;
    right: SmallTable;
    leftKey: string;
    rightKey: string;
    caption: string;
}

export const joinKinds = ['JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL JOIN'] as const;
export type JoinKind = (typeof joinKinds)[number];

function readSmallTable(text: string): SmallTable | null {
    const [name, head, ...lines] = text.trim().split('\n');
    if (!/^\w+$/.test(name) || !head || lines.length === 0) return null;
    const columns = readCells(head);
    const rows = lines.map(line => readCells(line).map(readNull));
    return rows.every(row => row.length === columns.length) ? {name, columns, rows} : null;
}

/** `ships.id = flights.ship_id`, then two tables after `---` lines and a `>` caption. */
export function parseJoin(source: string): JoinPicture | null {
    const [, body, caption] = /^([\s\S]*?)\n> (.+)\s*$/.exec(source.replace(/\r\n/g, '\n')) ?? [];
    if (!body) return null;
    const [condition, ...tables] = body.split(/^---$/m);
    const [left, right] = tables.map(readSmallTable);
    const keys = /^(\w+)\.(\w+) = (\w+)\.(\w+)$/.exec(condition.trim());
    if (tables.length !== 2 || !left || !right || !keys) return null;
    const [, leftName, leftKey, rightName, rightKey] = keys;
    const fits =
        leftName === left.name &&
        rightName === right.name &&
        left.columns.includes(leftKey) &&
        right.columns.includes(rightKey);
    return fits ? {left, right, leftKey, rightKey, caption} : null;
}

/** Rows of both tables and of the answer. A row and its pairs share a colour, a row that is left out is dropped. */
export function joinTables({left, right, leftKey, rightKey}: JoinPicture, kind: JoinKind) {
    const leftIndex = left.columns.indexOf(leftKey);
    const rightIndex = right.columns.indexOf(rightKey);
    const keepsLeft = kind === 'LEFT JOIN' || kind === 'FULL JOIN';
    const keepsRight = kind === 'RIGHT JOIN' || kind === 'FULL JOIN';
    const answer: DataRow[] = [];
    const groupOf = (key: string | null) => (key === null ? -1 : left.rows.findIndex(row => row[leftIndex] === key));

    const leftRows = left.rows.map((cells): DataRow => {
        const group = groupOf(cells[leftIndex]);
        const pairs = right.rows.filter(row => cells[leftIndex] !== null && row[rightIndex] === cells[leftIndex]);
        for (const pair of pairs) answer.push({cells: [...cells, ...pair], group});
        if (pairs.length) return {cells, group};
        if (keepsLeft) answer.push({cells: [...cells, ...right.columns.map(() => null)]});
        return {cells, isDropped: !keepsLeft};
    });
    const rightRows = right.rows.map((cells): DataRow => {
        const group = groupOf(cells[rightIndex]);
        if (group >= 0) return {cells, group};
        if (keepsRight) answer.push({cells: [...left.columns.map(() => null), ...cells]});
        return {cells, isDropped: !keepsRight};
    });
    return {leftRows, rightRows, answer};
}

export interface QueryStage {
    /** Number of the line of the query that works now. */
    line: number;
    columns: string[];
    rows: DataRow[];
    note: string;
}

export interface QueryPicture {
    lines: string[];
    stages: QueryStage[];
}

function readStage(text: string, lines: string[]): QueryStage | null {
    const [clause, head, ...rest] = text.trimEnd().split('\n');
    const note = rest.at(-1);
    const line = lines.indexOf(clause.trim());
    if (line < 0 || !head || !note?.startsWith('> ')) return null;
    const columns = readCells(head);
    const rows = rest.slice(0, -1).map((text): DataRow => {
        const [, dropped, group, cells] = /^(- )?(?:(\d+)\) )?(.*)$/.exec(text)!;
        return {
            cells: readCells(cells).map(readNull),
            ...(dropped && {isDropped: true}),
            ...(group && {group: Number(group) - 1}),
        };
    });
    return rows.every(row => row.cells.length === columns.length) ? {line, columns, rows, note: note.slice(2)} : null;
}

/** A query, then `=== line of the query` parts in the order the database works: column names, rows and a `>` note. */
export function parseQuery(source: string): QueryPicture | null {
    const [query, ...parts] = source.replace(/\r\n/g, '\n').split(/^=== /m);
    const lines = query.trimEnd().split('\n');
    const stages = parts.map(part => readStage(part, lines));
    return stages.length > 1 && stages.every(stage => stage !== null) ? {lines, stages} : null;
}
