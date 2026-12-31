import type {DemandSnapshot} from './useJobDemand';

export function vacancyScores(snapshot?: DemandSnapshot): ReadonlyMap<string, number> {
    const rows = Object.entries(snapshot?.directions ?? {}).flatMap(([id, row]) =>
        row ? [[id, row.count] as const] : [],
    );
    const highest = Math.max(0, ...rows.map(([, count]) => count));
    return new Map(rows.map(([id, count]) => [id, highest ? Math.ceil((6 * count) / highest) : 0]));
}

export function marketMetrics(snapshot?: DemandSnapshot) {
    const values = vacancyScores(snapshot);
    const rows = Object.entries(snapshot?.directions ?? {}).flatMap(([id, row]) => (row ? [{id, ...row}] : []));
    return new Map(
        rows.map(row => {
            const filter = snapshot?.filters?.[row.id];
            const rank = 1 + rows.filter(other => other.count > row.count).length;
            return [
                row.id,
                {
                    ...row,
                    date: snapshot?.date,
                    technology: !filter?.role && !filter?.query ? filter?.technology : undefined,
                    stars: values.get(row.id) ?? 0,
                    rank,
                    total: rows.length,
                },
            ] as const;
        }),
    );
}

export type MarketMetric = ReturnType<typeof marketMetrics> extends Map<string, infer T> ? T : never;
