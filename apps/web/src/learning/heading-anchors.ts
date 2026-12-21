interface MarkdownNode {
    type: string;
    tagName?: string;
    value?: string;
    properties?: Record<string, unknown>;
    children?: MarkdownNode[];
}

function getText(node: MarkdownNode): string {
    if (node.type === 'text') return node.value ?? '';
    if (node.type === 'element' && node.tagName === 'img') return String(node.properties?.alt ?? '');
    if (node.type === 'element' && node.tagName === 'br') return ' ';
    return (node.children ?? []).map(getText).join('');
}

function headingSlug(text: string): string {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^\p{L}\p{N}\p{M}_\s-]/gu, '')
        .replace(/\s/g, '-');
}

function uniqueSlug(base: string, used: Set<string>): string {
    const slug = base || 'section';
    let candidate = slug;
    let suffix = 0;

    while (used.has(candidate)) {
        suffix += 1;
        candidate = `${slug}-${suffix}`;
    }

    used.add(candidate);
    return candidate;
}

export function rehypeHeadingAnchors() {
    return (tree: MarkdownNode) => {
        const used = new Set<string>();
        const visit = (node: MarkdownNode) => {
            if (node.type === 'element' && /^h[1-6]$/.test(node.tagName ?? '')) {
                const id = node.properties?.id;
                if (typeof id === 'string' && id) {
                    used.add(id);
                } else {
                    node.properties = {...node.properties, id: uniqueSlug(headingSlug(getText(node)), used)};
                }
            }

            node.children?.forEach(visit);
        };

        visit(tree);
    };
}
