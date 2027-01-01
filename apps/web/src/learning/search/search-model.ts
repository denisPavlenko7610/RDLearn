export type SearchItemType = 'course' | 'lesson' | 'exercise' | 'article';

export interface SearchItem {
    type: SearchItemType;
    id: string;
    title: string;
    text: string;
    url: string;
    aliases?: string[];
    language?: string;
    languages?: string[];
    version?: string;
}

export interface SearchFilters {
    type?: SearchItemType;
    language?: string;
    version?: string;
}

export interface SearchIndex {
    schemaVersion: 1;
    items: SearchItem[];
}

function normalize(value: string): string {
    return value.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
}

const russianEndings = [
    'иями',
    'ями',
    'ами',
    'ого',
    'его',
    'ому',
    'ему',
    'ыми',
    'ими',
    'ием',
    'ие',
    'ия',
    'ые',
    'ое',
    'ей',
    'ий',
    'ый',
    'ой',
    'ая',
    'яя',
    'ую',
    'юю',
    'ов',
    'ев',
    'ам',
    'ям',
    'ах',
    'ях',
    'ии',
    'а',
    'я',
    'ы',
    'и',
    'е',
    'у',
    'ю',
    'о',
];

function stem(token: string): string {
    if (!/[а-яё]/.test(token)) return token;
    const ending = russianEndings.find(value => token.length - value.length >= 3 && token.endsWith(value));
    return ending ? token.slice(0, -ending.length) : token;
}

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function termPattern(term: string): RegExp {
    const root = stem(term);
    const inflection = root === term ? '' : '[\\p{L}]*';
    return new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapeRegExp(root)}${inflection}(?=$|[^\\p{L}\\p{N}])`, 'u');
}

interface PreparedSearchItem {
    item: SearchItem;
    index: number;
    title: string;
    aliases: string[];
    text: string;
}

const preparedByItems = new WeakMap<readonly SearchItem[], PreparedSearchItem[]>();

function prepareItems(items: readonly SearchItem[]): PreparedSearchItem[] {
    const cached = preparedByItems.get(items);
    if (cached) return cached;

    const prepared = items.map((item, index) => ({
        item,
        index,
        title: normalize(item.title),
        aliases: (item.aliases ?? []).map(normalize),
        text: item.text.toLowerCase(),
    }));
    preparedByItems.set(items, prepared);
    return prepared;
}

function termsIn(value: string, patterns: RegExp[]): boolean {
    return patterns.every(pattern => pattern.test(value));
}

function termsInOneSentence(value: string, patterns: RegExp[]): boolean {
    return value.split(/[.!?…;\n]+/).some(sentence => termsIn(sentence, patterns));
}

/** Exact titles rank first, then title prefixes, aliases, and increasingly broad text matches. */
export function searchContent(items: readonly SearchItem[], query: string): SearchItem[] {
    const normalizedQuery = normalize(query);
    if (!normalizedQuery) return [];

    const terms = normalizedQuery.match(/[\p{L}\p{N}]+/gu) ?? [];
    if (terms.length === 0) return [];
    const patterns = terms.map(termPattern);
    return prepareItems(items)
        .map(entry => {
            const rank =
                entry.title === normalizedQuery
                    ? 0
                    : entry.title.startsWith(normalizedQuery)
                      ? 1
                      : entry.aliases.some(alias => termsIn(alias, patterns))
                        ? 2
                        : entry.text.includes(normalizedQuery)
                          ? 3
                          : termsIn(entry.text, patterns)
                            ? termsInOneSentence(entry.text, patterns)
                                ? 4
                                : 5
                            : undefined;
            return rank === undefined ? undefined : {item: entry.item, index: entry.index, rank};
        })
        .filter((result): result is {item: SearchItem; index: number; rank: number} => result !== undefined)
        .sort((left, right) => left.rank - right.rank || left.index - right.index)
        .map(({item}) => item);
}

export function filterSearchItems(items: readonly SearchItem[], filters: SearchFilters): SearchItem[] {
    return items.filter(item => {
        if (filters.type && item.type !== filters.type) return false;
        if (filters.language && item.language !== filters.language && !item.languages?.includes(filters.language)) {
            return false;
        }
        return !filters.version || item.version === filters.version;
    });
}

export function parseSearchIndex(value: unknown): SearchIndex {
    if (typeof value !== 'object' || value === null || !('schemaVersion' in value) || !('items' in value)) {
        throw new Error('The search index has an invalid shape.');
    }
    const candidate = value as {schemaVersion: unknown; items: unknown};
    if (candidate.schemaVersion !== 1 || !Array.isArray(candidate.items) || !candidate.items.every(isSearchItem)) {
        throw new Error('The search index has an unsupported version or invalid items.');
    }
    return {schemaVersion: 1, items: candidate.items};
}

function isSearchItem(value: unknown): value is SearchItem {
    if (typeof value !== 'object' || value === null) return false;
    const item = value as Record<string, unknown>;
    return (
        (item.type === 'course' || item.type === 'lesson' || item.type === 'exercise' || item.type === 'article') &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.text === 'string' &&
        typeof item.url === 'string' &&
        item.url.startsWith('/') &&
        !item.url.startsWith('//') &&
        (item.aliases === undefined ||
            (Array.isArray(item.aliases) && item.aliases.every(alias => typeof alias === 'string'))) &&
        (item.language === undefined || (typeof item.language === 'string' && item.language.length > 0)) &&
        (item.languages === undefined ||
            (Array.isArray(item.languages) &&
                item.languages.every(language => typeof language === 'string' && language.length > 0))) &&
        (item.version === undefined || (typeof item.version === 'string' && item.version.length > 0))
    );
}
