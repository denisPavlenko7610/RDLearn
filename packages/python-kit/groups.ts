/** Archives with packages. A lesson downloads only those that its program names. */
export const packageGroups = ['web', 'database', 'testing', 'data', 'charts'] as const;
export type PackageGroup = (typeof packageGroups)[number];

const signs: [PackageGroup, RegExp][] = [
    ['database', /^\s*(?:from|import) sqlalchemy\b/m],
    ['testing', /^\s*(?:from|import) pytest\b|^(?:async )?def test_/m],
];

/** The groups of a FastAPI program. */
export function findGroups(source: string): PackageGroup[] {
    return ['web', ...signs.filter(([, sign]) => sign.test(source)).map(([group]) => group)];
}

/** pandas draws with Matplotlib without naming it: `table.plot()`. */
export const drawsCharts = (source: string): boolean => /\bmatplotlib\b|\.(?:plot|hist|boxplot)\b/.test(source);
