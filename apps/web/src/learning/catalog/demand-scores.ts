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
    const frameworks = (snapshot?.directions['frontend-developer']?.searches ?? []).flatMap(search => {
        const {technology, role, query} = search.filter;
        if (!technology || role || query || search.count == null || !search.url) return [];
        return [{name: technology, count: search.count, url: search.url, date: search.date}];
    });
    const rows = Object.entries(snapshot?.directions ?? {}).flatMap(([id, row]) => (row ? [{id, ...row}] : []));
    return new Map(
        rows.map(row => {
            const filter = row.filter;
            const rank = 1 + rows.filter(other => other.count > row.count).length;
            return [
                row.id,
                {
                    ...row,
                    date: row.date ?? snapshot?.date,
                    technology: !filter?.role && !filter?.query ? filter?.technology : undefined,
                    frameworks: row.id === 'frontend-developer' || row.id === 'fullstack-javascript' ? frameworks : [],
                    stars: values.get(row.id) ?? 0,
                    rank,
                    total: rows.length,
                },
            ] as const;
        }),
    );
}

export type MarketMetric = ReturnType<typeof marketMetrics> extends Map<string, infer T> ? T : never;
