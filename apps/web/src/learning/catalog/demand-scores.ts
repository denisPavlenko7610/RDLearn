import type {CompetitionSample} from './useJobDemand';

export function demandScores(sample?: CompetitionSample): ReadonlyMap<string, number> {
    if (!sample || Date.now() - Date.parse(sample.end) >= 42 * 86_400_000) return new Map();
    const comparable = Object.entries(sample.directions)
        .filter(([, row]) => row.vacancies >= 30)
        .map(([id, {vacancies, applications}]) => [id, vacancies / (1 + applications / vacancies)] as const);
    if (comparable.length < 2) return new Map();
    const highest = Math.max(...comparable.map(([, value]) => value));
    return new Map(comparable.map(([id, value]) => [id, 10 * value / highest]));
}
