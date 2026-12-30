interface MarkdownNode {
    type: string;
    depth?: number;
    ordered?: boolean | null;
    meta?: string | null;
    value?: string;
    data?: {hProperties?: Record<string, unknown>};
    children?: MarkdownNode[];
}

/** Text of this length is enough for one step, even without an activity after it. */
const enoughWords = 45;
/** A shorter remark after the last activity of a chapter stays with that activity. */
const fewWords = 18;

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

/** Splits one `##` chapter into small steps: a short text and the example, question or picture that follows it. */
export function splitChapter(nodes: readonly MarkdownNode[]): MarkdownNode[][] {
    // A story or a summary reads as one page.
    if (!nodes.some(({type}) => type === 'code')) return [[...nodes]];
    const pieces: Piece[] = [];
    for (const node of nodes) {
        const last = pieces.at(-1);
        const active = node.type === 'code';
        const continuesActive = last?.active && active && /\boutput\b/.test(node.meta ?? '');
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
