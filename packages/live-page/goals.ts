/**
 * What must be true on the learner's page. Every named condition has to hold.
 * The site checks pages without scripts itself, `apps/runner/live` checks the others.
 */
export interface PageGoal {
    id: string;
    /** The goal in the learner's words, shown in the result. */
    title: string;
    /** CSS selector of the elements that the goal is about. */
    select: string;
    /**
     * What a person does before the look, one act in a line: `click button`, `type #name = Мира`, `press input Enter`,
     * `wait 50`. Only pages with scripts have steps, and every goal starts from a new page.
     */
    steps?: string[];
    /** Changes of the learner's code before the run: a test must notice that the site under test is broken. */
    replace?: {from: string; to: string}[];
    /** Width of the page in pixels; `defaultPageWidth` without it. */
    width?: number;
    /** Keeps the elements with exactly this text; line breaks and extra spaces do not matter. */
    text?: string;
    /** Keeps the elements with these attributes; `true` accepts any value that is not empty. */
    attributes?: Record<string, string | true>;
    /** How many elements must be left; without it one is enough. Zero means that there must be none. */
    count?: number;
    /** Computed styles of every element that is left. The value may be written in any units. */
    styles?: Record<string, string>;
    /** The elements stand side by side, one under another, or do not stick out of the page. */
    layout?: 'row' | 'column' | 'fits';
}

/** Why a goal is not reached yet. */
export type PageProblem =
    | {kind: 'missing'}
    | {kind: 'count'; found: number}
    | {kind: 'style'; property: string; actual: string}
    | {kind: 'layout'}
    /** The element of this step is not on the page. */
    | {kind: 'step'; step: string}
    /** The learner's code stopped with an error. */
    | {kind: 'error'; message: string};

export const defaultPageWidth = 800;

const normalize = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();

/** Lets the browser turn the expected value into its own form, so `1rem`, `16px` and `#fff` with `white` agree. */
function readStyles(element: HTMLElement, property: string, expected: string): {actual: string; expected: string} {
    const {style} = element;
    const view = element.ownerDocument.defaultView!;
    const read = () => view.getComputedStyle(element).getPropertyValue(property);
    const before = style.cssText;
    // A transition would keep the old value for a while.
    if (!property.startsWith('transition')) style.setProperty('transition', 'none', 'important');
    const actual = read();
    style.setProperty(property, expected, 'important');
    const wanted = style.getPropertyValue(property) ? read() : expected;
    style.cssText = before;
    return {actual, expected: wanted};
}

function stylesMatch(actual: string, expected: string): boolean {
    if (actual === expected) return true;
    const actualPixels = actual.match(/^(-?\d+(?:\.\d+)?)px$/);
    const expectedPixels = expected.match(/^(-?\d+(?:\.\d+)?)px$/);
    return (
        actualPixels !== null &&
        expectedPixels !== null &&
        Math.abs(Number(actualPixels[1]) - Number(expectedPixels[1])) <= 0.25
    );
}

function hasLayout(elements: readonly HTMLElement[], layout: NonNullable<PageGoal['layout']>): boolean {
    const boxes = elements.map(element => element.getBoundingClientRect());
    if (layout === 'fits') {
        const page = elements[0].ownerDocument.documentElement;
        return boxes.every(box => box.left >= -1 && box.right <= page.clientWidth + 1);
    }
    return boxes
        .slice(1)
        .every((box, index) =>
            layout === 'row' ? box.left >= boxes[index].right - 1 : box.top >= boxes[index].bottom - 1,
        );
}

/** Looks at the finished page, not at the code: any way that leads there is right. */
export function findPageProblem(goal: PageGoal, page: Document): PageProblem | null {
    const found = [...page.querySelectorAll<HTMLElement>(goal.select)].filter(
        element =>
            (goal.text === undefined || normalize(element.textContent) === goal.text) &&
            Object.entries(goal.attributes ?? {}).every(([name, value]) =>
                value === true ? normalize(element.getAttribute(name)) !== '' : element.getAttribute(name) === value,
            ),
    );
    if (goal.count !== undefined && found.length !== goal.count) {
        return found.length === 0 ? {kind: 'missing'} : {kind: 'count', found: found.length};
    }
    if (goal.count === 0) return null;
    if (found.length === 0) return {kind: 'missing'};
    for (const [property, value] of Object.entries(goal.styles ?? {})) {
        for (const element of found) {
            const {actual, expected} = readStyles(element, property, value);
            if (!stylesMatch(actual, expected)) return {kind: 'style', property, actual};
        }
    }
    return goal.layout && !hasLayout(found, goal.layout) ? {kind: 'layout'} : null;
}
