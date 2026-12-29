/** Rough width of a mark in cells of a narrow screen: names of neighbours must not run into each other. */
const markWidth = (name: string) => (name.length * 7 + 6) / 28;

/** Marks that would overlap stand under each other. */
export function stackMarks(
    marks: Record<string, number>,
    spacious = false,
): {name: string; at: number; level: number}[] {
    const placed: {name: string; at: number; level: number}[] = [];
    for (const [name, at] of Object.entries(marks)) {
        const overlaps = (level: number) =>
            placed.some(
                other =>
                    other.level === level &&
                    Math.abs(other.at - at) < (spacious ? 1 : (markWidth(name) + markWidth(other.name)) / 2),
            );
        let level = 0;
        while (overlaps(level)) level++;
        placed.push({name, at, level});
    }
    return placed;
}

export const countLevels = (marks: Record<string, number> = {}): number =>
    Math.max(0, ...stackMarks(marks).map(({level}) => level + 1));
