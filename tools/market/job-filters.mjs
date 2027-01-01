import {isDeepStrictEqual} from 'node:util';
import filters from '../../apps/web/src/learning/catalog/job-filters.json' with {type: 'json'};

export {filters};

// A recent snapshot can still describe an older set of searches.
export const matchesFilters = candidate => isDeepStrictEqual(candidate, filters);

export function warmingUp(result) {
    return result.warnings?.some(message => /warming up/i.test(message)) ?? false;
}

export function acceptsSlice(filter, result) {
    if (warmingUp(result)) return false;
    const link = URL.parse(result.cite?.url);
    if (link?.origin !== 'https://alion.io' || !/^\/jobs(?:\/|$)/.test(link.pathname)) return false;
    const applied = result.filters_applied ?? {};
    const input = value => typeof value === 'string' ? value : value?.input;
    if (Object.entries(filter).some(([key, value]) => input(applied[key]) !== value)) return false;
    if (['role', 'technology', 'query'].some(key => !Object.hasOwn(filter, key) && applied[key])) return false;

    // Searches without a requested role must not be narrowed to one.
    if (!filter.role &&
        (applied.role || link.searchParams.has('role_ids') || link.searchParams.has('role_leaf_ids'))) {
        return false;
    }
    return true;
}

// The technology slice already includes every role. Never substitute an overlapping text search.
const fullstack = new Set([
    'backend-dotnet', 'fullstack-javascript', 'java-developer', 'python-developer', 'php-developer', 'go-developer',
]);

export function headlineSearch(id, searches) {
    if (fullstack.has(id)) return searches.find(search => search.filter.technology && search.count !== null);
    if (searches[0].filter.role) return searches[0].count === null ? undefined : searches[0];
    return searches.filter(search => search.count !== null)
        .reduce((current, search) => !current || search.count > current.count ? search : current, undefined);
}

// Statistics may be cached across midnight. Keep the source date on each search.
export function isCurrentMeasure(date, collected) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const age = Date.parse(collected) - Date.parse(date);
    return age === 0 || age === 86_400_000;
}
