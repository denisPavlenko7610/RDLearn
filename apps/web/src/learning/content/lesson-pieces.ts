interface MarkdownNode {
    type: string;
    depth?: number;
    lang?: string | null;
    ordered?: boolean | null;
    meta?: string | null;
    value?: string;
    data?: {hProperties?: Record<string, unknown>};
    children?: MarkdownNode[];
}

/** Text of this length is enough for one step, even without an activity after it. */
const enoughWords = 130;
/** A shorter remark after the last activity of a chapter stays with that activity. */
const fewWords = 18;
/** A question checks the example above it, so it needs no text of its own. */
const questions = new Set(['quiz', 'predict', 'fill', 'bug', 'order', 'pairs', 'talk', 'ask', 'compare', 'work']);

function countWords(node: MarkdownNode): number {
    if (node.value) return node.value.split(/\s+/).filter(word => /[\p{L}\p{N}]/u.test(word)).length;
    return (node.children ?? []).reduce((sum, child) => sum + countWords(child), 0);
}

function endsWithColon(node: MarkdownNode | undefined): boolean {
    if (!node) return false;
    return node.value ? node.value.trimEnd().endsWith(':') : endsWithColon(node.children?.at(-1));
}

interface Piece {
    nodes: MarkdownNode[];
    words: number;
    /** Code, a picture or an activity: the learner does something here before going on. */
    active: boolean;
}

function isQuestion(node: MarkdownNode | undefined): boolean {
    return node?.type === 'code' && questions.has(node.lang ?? '');
}

/** Text after an example explains that example, unless it leads to the next one. */
function explainsPrevious(nodes: readonly MarkdownNode[], index: number, previous: Piece): boolean {
    if (isQuestion(previous.nodes.at(-1)) || previous.words >= enoughWords) return false;
    const rest = nodes.slice(index);
    const next = rest.findIndex(({type, depth}) => type === 'code' || (type === 'heading' && depth! > 2));
    const text = next < 0 ? rest : rest.slice(0, next);
    if (text.length === 0 || endsWithColon(text.at(-1))) return false;
    return next < 0 || rest[next].type === 'heading' || isQuestion(rest[next]);
}

/** One step holds one question, so the next one opens its own step. */
function closesStep(node: MarkdownNode, previous: Piece): boolean {
    return isQuestion(node) && !isQuestion(previous.nodes.at(-1));
}

/** Splits one `##` chapter into full steps: a text, its example or picture, the explanation and a question about it. */
export function splitChapter(nodes: readonly MarkdownNode[]): MarkdownNode[][] {
    // A story or a summary reads as one page.
    if (!nodes.some(({type}) => type === 'code')) return [[...nodes]];
    const pieces: Piece[] = [];
    for (const [index, node] of nodes.entries()) {
        const last = pieces.at(-1);
        if (last?.active && node.type !== 'code' && explainsPrevious(nodes, index, last)) {
            last.nodes.push(node);
            last.words += countWords(node);
            continue;
        }
        const active = node.type === 'code';
        const continuesActive =
            last?.active && active && (/\boutput\b/.test(node.meta ?? '') || closesStep(node, last));
        const isLong = !!last && !active && last.words >= enoughWords && !endsWithColon(last.nodes.at(-1));
        const isSubheading = node.type === 'heading' && node.depth! > 2;
        const afterHeading = last?.nodes.at(-1)?.type === 'heading';
        if (!last || (last.active && !continuesActive) || ((isLong || isSubheading) && !afterHeading)) {
            pieces.push({nodes: [node], words: active ? 0 : countWords(node), active});
            continue;
        }
        last.nodes.push(node);
        last.active ||= active;
        if (!active) last.words += countWords(node);
    }
    const tail = pieces.at(-1)!;
    if (pieces.length > 1 && !tail.active && tail.words < fewWords) {
        pieces.pop();
        pieces.at(-1)!.nodes.push(...tail.nodes);
    }
    return pieces.map(piece => piece.nodes);
}

/** Top-level `##` chapters without the introduction, every one split into its steps. */
export function splitLesson(children: readonly MarkdownNode[]): MarkdownNode[][][] {
    const chapters: MarkdownNode[][] = [];
    for (const node of children) {
        if (node.type === 'heading' && node.depth === 2) chapters.push([]);
        chapters.at(-1)?.push(node);
    }
    return chapters.map(splitChapter);
}

/** Marks what belongs to the second and later steps of a chapter; rehypeLessonSections turns the marks into elements. */
export function remarkLessonPieces() {
    return (tree: MarkdownNode) => {
        for (const pieces of splitLesson(tree.children ?? [])) {
            for (const [index, nodes] of pieces.entries()) {
                if (index === 0) continue;
                for (const node of nodes) {
                    node.data = {...node.data, hProperties: {...node.data?.hProperties, dataPiece: index + 1}};
                }
            }
        }
    };
}

/** The first step of a chapter keeps the id of its heading, which older saved places also use. */
export function pieceId(chapterId: string, number: number): string {
    return number === 1 ? chapterId : `${chapterId}~${number}`;
}
