import {filterSearchItems, parseSearchIndex, type SearchItem, type SearchFilters} from './search-model.ts';

type RequestJson = (path: string) => Promise<unknown>;

async function fetchJson(path: string): Promise<unknown> {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Search index request failed: ${response.status}`);
    return response.json();
}

export async function loadSearchCatalog(request: RequestJson = fetchJson) {
    const data = await request('/content/search-index.json');
    // Older static deployments still serve the full version 1 index.
    const parts = new Map<SearchItem, string>();
    const cache = new Map<string, Promise<Record<string, unknown>>>();
    let items: SearchItem[];
    if (typeof data === 'object' && data && 'schemaVersion' in data && data.schemaVersion === 2) {
        if (!('items' in data) || !Array.isArray(data.items)) throw new Error('Invalid search catalog');
        items = data.items.map(entry => {
            if (typeof entry?.part !== 'string' || !/^[a-f0-9]{20}$/.test(entry.part)) {
                throw new Error('Invalid search part name');
            }
            const {part, ...fields} = entry;
            const item = {...fields, text: ''};
            parts.set(item, part);
            return item;
        });
        parseSearchIndex({schemaVersion: 1, items});
    } else {
        items = parseSearchIndex(data).items;
    }

    function readPart(part: string) {
        let pending = cache.get(part);
        if (!pending) {
            pending = request('/content/search/' + part + '.json')
                .then(value => {
                    if (!value || typeof value !== 'object' || Array.isArray(value))
                        throw new Error('Invalid search part');
                    const texts = value as Record<string, unknown>;
                    for (const [item, name] of parts) {
                        if (name === part && typeof texts[item.type + ':' + item.id] !== 'string') {
                            throw new Error('Incomplete search part');
                        }
                    }
                    return texts;
                })
                .catch(error => {
                    cache.delete(part);
                    throw error;
                });
            cache.set(part, pending);
        }
        return pending;
    }

    async function withText(current: SearchItem[], filters: SearchFilters) {
        const names = new Set<string>();
        for (const item of filterSearchItems(current, filters)) {
            const part = parts.get(item);
            if (part) names.add(part);
        }
        if (!names.size) return current;
        const loaded = new Map(await Promise.all([...names].map(async name => [name, await readPart(name)] as const)));
        // Replace only hydrated entries. The search model caches normalization by array identity.
        return current.map(item => {
            const part = parts.get(item);
            const text = part && loaded.get(part)?.[item.type + ':' + item.id];
            return typeof text === 'string' ? {...item, text} : item;
        });
    }

    function needsText(current: SearchItem[], filters: SearchFilters) {
        return parts.size > 0 && filterSearchItems(current, filters).some(item => parts.has(item));
    }

    return {items, withText, needsText};
}
