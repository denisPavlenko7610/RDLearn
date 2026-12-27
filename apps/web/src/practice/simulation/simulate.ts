type Position = { row: number; column: number };
type Frame = Position & { collected: number };

const directions = new Map<string, Position>([
    ['RIGHT', {row: 0, column: 1}],
    ['LEFT', {row: 0, column: -1}],
    ['UP', {row: -1, column: 0}],
    ['DOWN', {row: 1, column: 0}],
]);

export function simulate(grid: readonly string[], lines: readonly string[]) {
    const row = grid.findIndex(line => line.includes('R'));
    let frame: Frame = {row, column: grid[row].indexOf('R'), collected: 0};
    const frames = [frame];
    const total = grid.join('').split('*').length - 1;
    const takenAt = new Map<string, number>();
    let error: { line: number; kind: 'wall' | 'empty' | 'unknown' } | undefined;

    for (const [index, command] of lines.entries()) {
        const direction = directions.get(command);
        if (direction) {
            const nextRow = frame.row + direction.row;
            const nextColumn = frame.column + direction.column;
            const cell = grid[nextRow]?.[nextColumn];
            if (!cell || cell === '#') {
                error = {line: index + 1, kind: 'wall'};
                break;
            }
            frame = {...frame, row: nextRow, column: nextColumn};
        } else if (command === 'TAKE') {
            const key = `${frame.row}:${frame.column}`;
            if (grid[frame.row][frame.column] !== '*' || takenAt.has(key)) {
                error = {line: index + 1, kind: 'empty'};
                break;
            }
            takenAt.set(key, frames.length);
            frame = {...frame, collected: frame.collected + 1};
        } else {
            error = {line: index + 1, kind: 'unknown'};
            break;
        }
        frames.push(frame);
    }

    return {frames, takenAt, total, error, completed: !error && frame.collected === total};
}

export function commandLines(stdout: string): string[] {
    const commands = stdout.replaceAll('\r\n', '\n');
    return commands ? commands.replace(/\n$/, '').split('\n') : [];
}