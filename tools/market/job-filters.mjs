import {isDeepStrictEqual} from 'node:util';
import filters from '../../apps/web/src/learning/catalog/job-filters.json' with {type: 'json'};

export {filters};

// A recent snapshot can still describe an older set of searches.
export const matchesFilters = candidate => isDeepStrictEqual(candidate, filters);

export function acceptsSlice(filter, result) {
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
