import type {DemandSnapshot} from './useJobDemand';

export function vacancyScores(snapshot?: DemandSnapshot): ReadonlyMap<string, number> {
    const rows = Object.entries(snapshot?.directions ?? {}).flatMap(([id, row]) =>
        row ? [[id, row.count] as const] : [],
    );
    const highest = Math.max(0, ...rows.map(([, count]) => count));
    return new Map(rows.map(([id, count]) => [id, highest ? (10 * count) / highest : 0]));
}

export function marketMetrics(snapshot?: DemandSnapshot) {
    const values = vacancyScores(snapshot);
    const rows = Object.entries(snapshot?.directions ?? {}).flatMap(([id, row]) => (row ? [{id, ...row}] : []));
    const timed = rows.filter(row => row.medianDays !== undefined && (row.closed ?? 0) >= 30);
    const sample = snapshot?.competition;
    const fresh = sample && Date.now() - Date.parse(sample.end) < 42 * 86_400_000 ? sample : undefined;
    const ratios = Object.values(fresh?.directions ?? {})
        .filter(r => r.vacancies >= 30)
        .map(r => r.applications / r.vacancies);
    return new Map(
        rows.map(row => {
            const cohort = fresh?.directions[row.id];
            const ratio = cohort && cohort.vacancies >= 30 ? cohort.applications / cohort.vacancies : undefined;
            const days = (row.closed ?? 0) >= 30 ? row.medianDays : undefined;
            const competition =
                ratio !== undefined
                    ? ratios.length > 1
                        ? ratios.filter(r => r < ratio).length / (ratios.length - 1)
                        : undefined
                    : days !== undefined && timed.length > 1
                      ? timed.filter(r => (r.medianDays ?? 0) > days).length / (timed.length - 1)
                      : undefined;
            const rank = 1 + rows.filter(other => other.count > row.count).length;
            return [
                row.id,
                {
                    ...row,
                    date: snapshot?.date,
                    volume: values.get(row.id) ?? 0,
                    rank,
                    total: rows.length,
                    competition,
                    ratio,
                    days,
                    cohort,
                },
            ] as const;
        }),
    );
}

export type MarketMetric = ReturnType<typeof marketMetrics> extends Map<string, infer T> ? T : never;
