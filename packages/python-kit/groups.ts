/** Archives with packages. A lesson downloads only those that its program names. */
export const packageGroups = ['web', 'database', 'testing'] as const;
export type PackageGroup = (typeof packageGroups)[number];

const signs: Record<Exclude<PackageGroup, 'web'>, RegExp> = {
    database: /^\s*(?:from|import) sqlalchemy\b/m,
    testing: /^\s*(?:from|import) pytest\b|^(?:async )?def test_/m,
};

export function findGroups(source: string): PackageGroup[] {
    return packageGroups.filter(group => group === 'web' || signs[group].test(source));
}
