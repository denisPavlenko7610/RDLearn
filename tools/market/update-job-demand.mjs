import {readFile, writeFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {isDeepStrictEqual} from 'node:util';
import {
    filters,
    matchesFilters,
    lostTechnologyCoverage,
    acceptsSlice,
    headlineSearch,
    isCurrentMeasure,
    warmingUp,
    hasCompleteSearches,
} from './job-filters.mjs';

const file = new URL('../../apps/web/public/job-demand.json', import.meta.url);
const entries = Object.entries(filters).flatMap(([id, candidates]) =>
    candidates.map((filter, index) => ({id, filter, index})),
);
const today = new Date().toISOString().slice(0, 10);
const interval = 14 * 86_400_000;
const validJobUrl = value => {
    try {
        const url = new URL(value);
        return url.origin === 'https://alion.io' && /^\/jobs(?:\/|$)/.test(url.pathname);
    } catch {
        return false;
    }
};
const validSearch = (search, filter, collected) => isDeepStrictEqual(search?.filter, filter) && (
    search.count === null ? search.url === undefined : Number.isSafeInteger(search.count) && search.count >= 0 &&
        isCurrentMeasure(search.collected ?? collected, collected) &&
        isCurrentMeasure(search.date, search.collected ?? collected) && validJobUrl(search.url)
);
const validSnapshot = snapshot =>
    /^\d{4}-\d{2}-\d{2}$/.test(snapshot?.date) && snapshot.date <= today &&
    matchesFilters(snapshot.filters) &&
    Object.keys(snapshot.directions ?? {}).length === Object.keys(filters).length &&
    Object.entries(filters).every(([id, candidates]) => {
        const row = snapshot.directions[id];
        if (row === null) return true;
        if (!Array.isArray(row?.searches) || row.searches.length !== candidates.length ||
            !row.searches.every((search, index) => validSearch(search, candidates[index], snapshot.date))) return false;
        const best = headlineSearch(id, row.searches);
        return best && Number.isSafeInteger(row.count) && row.count === best.count && row.url === best.url && row.date === best.date &&
            isDeepStrictEqual(row.filter, best.filter);
    });

async function json(url, retry = false) {
    const response = await fetch(url, {signal: AbortSignal.timeout(60_000)});
    if (response.status === 429 && (await response.clone().json().catch(() => null))?.meta?.remaining_today === 0) {
        throw new Error('Daily Alion quota exhausted');
    }
    if (retry && response.status === 429) {
        await delay(65_000);
        return json(url);
    }
    if (!response.ok) throw new Error(`${response.status} from ${url}`);
    return response.json();
}

function httpsUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined;
    } catch {
        return undefined;
    }
}

function competitionSample(payload) {
    const sourceUrl = httpsUrl(payload?.sourceUrl);
    const {source, coverage, start, end} = payload ?? {};
    const date = /^\d{4}-\d{2}-\d{2}$/;
    const endAge = Date.parse(today) - Date.parse(end);
    if (payload?.unit !== 'submitted-applications' || payload?.observationDays !== 14 || !sourceUrl ||
        typeof source !== 'string' || !source.trim() || source.length > 120 ||
        typeof coverage !== 'string' || !coverage.trim() || coverage.length > 240 ||
        !date.test(start) || !date.test(end) || Date.parse(end) - Date.parse(start) !== interval ||
        !(endAge >= interval && endAge < 3 * interval)) {
        throw new Error('Invalid or stale competition cohort');
    }

    const directions = {};
    for (const [id, row] of Object.entries(payload.directions ?? {})) {
        if (!Object.hasOwn(filters, id) || !Number.isSafeInteger(row?.vacancies) || row.vacancies <= 0 ||
            !Number.isSafeInteger(row.applications) || row.applications < 0) {
            throw new Error('Invalid per-direction applications aggregate');
        }
        directions[id] = {vacancies: row.vacancies, applications: row.applications};
    }
    if (!Object.keys(directions).length) throw new Error('Empty competition cohort');
    return {source, sourceUrl, coverage, start, end, directions};
}

async function loadCompetition(previous) {
    const endpoint = process.env.JOB_APPLICATIONS_FEED_URL;
    if (!endpoint) return undefined;
    try {
        const url = httpsUrl(endpoint);
        if (!url) throw new Error('The applications feed must use HTTPS');
        return competitionSample(await json(url));
    } catch {
        console.warn('Could not refresh the submitted applications cohort.');
        if (previous && Date.parse(today) - Date.parse(previous.end) < 3 * interval) return previous;
        return undefined;
    }
}

async function save(snapshot) {
    await writeFile(file, JSON.stringify(snapshot, null, 2) + '\n');
}

let previous = JSON.parse(await readFile(file, 'utf8'));
if (process.argv.includes('--production')) {
    if (process.env.GITHUB_ACTIONS !== 'true') {
        const bundled = JSON.parse(await readFile(file, 'utf8'));
        if (!validSnapshot(bundled)) throw new Error('Invalid bundled vacancy snapshot');
        process.exit(0);
    }
    try {
        const published = await json('https://rdlearn.pages.dev/job-demand.json?check=' + Date.now());
        if (validSnapshot(published)) {
            const local = JSON.parse(await readFile(file, 'utf8'));
            if (published.date > local.date || (published.date === local.date && published.timingChecked)) await save(published);
        }
    } catch (error) {
        console.warn('Could not load published demand snapshot:', error.message);
        if (!error.message.startsWith('404 from')) throw error;
    }
    previous = JSON.parse(await readFile(file, 'utf8'));
    if (validSnapshot(previous) && !hasCompleteSearches(previous.directions) && previous.timingChecked) {
        previous.timingChecked = false;
        await save(previous);
    }
    if (validSnapshot(previous) && previous.timingChecked && hasCompleteSearches(previous.directions) &&
        Date.parse(today) - Date.parse(previous.date) < interval) {
        if (!previous.competition && process.env.JOB_APPLICATIONS_FEED_URL) {
            previous.competition = await loadCompetition();
            if (previous.competition) await save(previous);
        }
        process.exit(0);
    }
}

const searchResults = Object.fromEntries(Object.keys(filters).map(id => [id, Array(filters[id].length)]));
for (let offset = 0; offset < entries.length; offset += 7) {
    // The anonymous limit is 30 units per minute. Each statistics call uses two.
    if (offset > 0 && offset % 14 === 0) await delay(65_000);
    const batch = entries.slice(offset, offset + 7);
    const results = await Promise.all(batch.map(async ({id, filter, index}) => {
        try {
            const endpoint = 'https://alion.io/mcp/rest/market_stats?' + new URLSearchParams(filter);
            let result = await json(endpoint, true);
            if (warmingUp(result) || (result.demand?.open_jobs == null && result.partial)) {
                await delay(65_000);
                result = await json(endpoint, true);
            }
            const count = result.demand?.open_jobs;
            const url = result.cite?.url;
            const date = result.cite?.as_of;
            if (!isCurrentMeasure(date, today) ||
                !acceptsSlice(filter, result) ||
                !Number.isSafeInteger(count) || count < 0) {
                throw new Error(JSON.stringify({
                    filters: result.filters_applied,
                    warnings: result.warnings,
                    count,
                    url
                }));
            }
            const {n, p50} = result.time_to_fill_days ?? {};
            const measured = Number.isSafeInteger(n) && n >= 30 && Number.isSafeInteger(p50) && p50 >= 0;
            return [id, index, measured ? {filter, count, url, date, medianDays: p50, closed: n} : {
                filter,
                count,
                url,
                date
            }];
        } catch (error) {
            if (error.message === 'Daily Alion quota exhausted') {
                if (process.env.GITHUB_EVENT_NAME === 'push' && validSnapshot(previous)) {
                    console.warn('Daily Alion quota exhausted. Keeping the previous snapshot.');
                    process.exit(0);
                }
                throw error;
            }
            console.error(id, JSON.stringify(filter), error.message);
            return [id, index, {filter, count: null}];
        }
    }));
    for (const [id, index, search] of results) searchResults[id][index] = search;
}
const directions = Object.fromEntries(Object.entries(filters).map(([id]) => {
    const searches = searchResults[id];
    const best = headlineSearch(id, searches);
    return [id, best ? {...best, searches} : null];
}));
const timingChecked = Object.values(directions).some(row => row?.searches.some(search => search.medianDays != null));
const snapshot = {date: today, filters, directions, timingChecked};
// Retain every previously verified slice. New filters may still be awaiting their first result.
const lostCoverage = Object.keys(filters).some(id => previous.directions[id] && !directions[id]) ||
    lostTechnologyCoverage(previous.directions, directions);
if (!snapshot.timingChecked || !validSnapshot(snapshot) || !hasCompleteSearches(directions) || lostCoverage) {
    const message = 'Incomplete Alion vacancy or closing time snapshot';
    if (validSnapshot(previous)) {
        if (!hasCompleteSearches(previous.directions) && previous.timingChecked) {
            previous.timingChecked = false;
            await save(previous);
        }
        console.warn(message + '. Keeping the previous snapshot.');
        process.exit(0);
    }
    throw new Error(message);
}
snapshot.competition = await loadCompetition(previous?.competition);
await save(snapshot);