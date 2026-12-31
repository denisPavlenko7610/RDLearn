import {isDeepStrictEqual} from 'node:util';
import filters from '../../apps/web/src/learning/catalog/job-filters.json' with {type: 'json'};

export {filters};

// A recent snapshot can still describe an older set of roles.
export const matchesFilters = candidate => isDeepStrictEqual(candidate, filters);

export function acceptsSlice(filter, result) {
    const link = URL.parse(result.cite?.url);
    if (link?.origin !== 'https://alion.io' || !/^\/jobs(?:\/|$)/.test(link.pathname)) return false;
    if (Object.keys(filter).some(key => !result.filters_applied?.[key])) return false;

    // A technology total must not be narrowed to a job family or a specialisation.
    if (filter.technology && !filter.role &&
        (result.filters_applied.role || link.searchParams.has('role_ids') || link.searchParams.has('role_leaf_ids'))) {
        return false;
    }
    if (filter.technology && ![...link.searchParams.keys()].some(key => /^technology_ids_\d+$/.test(key) && link.searchParams.get(key))) {
        return false;
    }
    return true;
}
