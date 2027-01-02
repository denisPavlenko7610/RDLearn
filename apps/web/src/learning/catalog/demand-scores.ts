import type {DemandSnapshot} from './useJobDemand';

export function vacancyScores(snapshot?: DemandSnapshot): ReadonlyMap<string, number> {
    const rows = Object.entries(snapshot?.directions ?? {}).flatMap(([id, row]) =>
        row ? [[id, row.count] as const] : [],
    );
    const highest = Math.max(0, ...rows.map(([, count]) => count));
    // A linear scale puts most directions in the lowest band when one count dominates.
    return new Map(
        rows.map(([id, count]) => {
            const halfStars = count > 0 ? Math.max(1, Math.round(12 * Math.sqrt(count / highest))) : 0;
            return [id, halfStars / 2] as const;
        }),
    );
}

export function marketMetrics(snapshot?: DemandSnapshot) {
    const values = vacancyScores(snapshot);
    const frontend = snapshot?.directions['frontend-developer'];

    const rows = Object.entries(snapshot?.directions ?? {}).flatMap(([id, row]) => (row ? [{id, ...row}] : []));
    return new Map(
        rows.map(row => {
            const filter = row.filter;
            const showFrameworks = row.id === 'frontend-developer' || row.id === 'fullstack-javascript';
            const searches = showFrameworks ? frontend?.searches : row.searches;
            const examples = (searches ?? [])
                .flatMap(search => {
                    const {technology, role, query} = search.filter;
                    if (showFrameworks && (role || query)) return [];
                    const name = technology ?? role ?? query;
                    if (!name || search.count == null || !search.url) return [];
                    return [{name, role, query, count: search.count, url: search.url, date: search.date}];
                })
                .sort((a, b) => b.count - a.count)
                .slice(0, 3);
            const rank = 1 + rows.filter(other => other.count > row.count).length;
            return [
                row.id,
                {
                    ...row,
                    date: row.date ?? snapshot?.date,
                    technology: !filter?.role && !filter?.query ? filter?.technology : undefined,
                    showFrameworks,
                    frameworks: examples,
                    stars: values.get(row.id) ?? 0,
                    rank,
                    total: rows.length,
                },
            ] as const;
        }),
    );
}

export type MarketMetric = ReturnType<typeof marketMetrics> extends Map<string, infer T> ? T : never;
