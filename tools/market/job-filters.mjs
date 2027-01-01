import {isDeepStrictEqual} from 'node:util';
import filters from '../../apps/web/src/learning/catalog/job-filters.json' with {type: 'json'};

export {filters};

// A recent snapshot can still describe an older set of searches.
export const matchesFilters = candidate => isDeepStrictEqual(candidate, filters);

export function hasCompleteSearches(directions) {
    return Object.keys(filters).every(id => {
        const searches = directions?.[id]?.searches;
        return Array.isArray(searches) && searches.length === filters[id].length &&
            searches.every(search => Number.isSafeInteger(search?.count) && search.count >= 0);
    });
}

export function warmingUp(result) {
    return result.warnings?.some(message => /warming up/i.test(message)) ?? false;
}

export function acceptsSlice(filter, result) {
    if (warmingUp(result)) return false;
    const link = URL.parse(result.cite?.url);
    if (link?.origin !== 'https://alion.io' || !/^\/jobs(?:\/|$)/.test(link.pathname)) return false;
    const applied = result.filters_applied ?? {};
    if (['React.js', 'Angular', 'Vue.js'].includes(filter.technology) &&
        applied.technology?.technologies_matched != null && applied.technology.technologies_matched !== 1) return false;
    const input = value => typeof value === 'string' ? value : value?.input;
    if (Object.entries(filter).some(([key, value]) => input(applied[key]) !== value)) return false;
    if (['role', 'technology', 'query'].some(key => !Object.hasOwn(filter, key) && applied[key])) return false;

    // Searches without a requested role must not be narrowed to one.
    if (!filter.role &&
        (applied.role || [...link.searchParams.keys()].some(key => /^role(?:_leaf)?_ids(?:_|$)/.test(key)))) {
        return false;
    }
    return true;
}

// A role or technology is the declared scope. Other searches may overlap or be broader.
export function headlineSearch(id, searches) {
    const primary = filters[id][0];
    if (primary.technology || primary.role) {
        return searches.find(search => isDeepStrictEqual(search.filter, primary) && search.count !== null);
    }
    return searches.filter(search => search.count !== null)
        .reduce((current, search) => !current || search.count > current.count ? search : current, undefined);
}

// Statistics may be cached across midnight. Keep the source date on each search.
export function isCurrentMeasure(date, collected) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const age = Date.parse(collected) - Date.parse(date);
    return age === 0 || age === 86_400_000;
}

export function lostTechnologyCoverage(previous, next) {
    return Object.entries(filters).some(([id, candidates]) => candidates.some(({technology}) => {
        if (!technology) return false;
        const measured = rows => rows[id]?.searches?.some(search =>
            search.filter.technology === technology && search.count != null);
        return measured(previous) && !measured(next);
    }));
}
