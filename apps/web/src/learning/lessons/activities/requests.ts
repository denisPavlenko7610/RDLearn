import {isServerLanguage} from '../../../../../../packages/runner-protocol/languages.ts';

/** An example of ASP.NET Core or FastAPI holds a server and, after a line "---", the requests that are sent to it. */
export function splitRequests(source: string): {code: string; requests: string} {
    const [code, requests = ''] = source.split(/^---\r?\n/m);
    return {code: code.trimEnd(), requests: requests.trimEnd()};
}

interface MarkdownNode {
    type: string;
    lang?: string | null;
    meta?: string | null;
    value?: string;
    data?: {hProperties?: Record<string, unknown>};
    children?: MarkdownNode[];
}

/** Takes the requests out of the code before it is highlighted; the example reads them from `data-requests`. */
export function remarkRequests() {
    return (tree: MarkdownNode) => {
        for (const node of tree.children ?? []) {
            if (node.type !== 'code' || !isServerLanguage(node.lang) || !node.value) continue;
            const {code, requests} = splitRequests(node.value);
            node.value = code;
            if (requests) node.data = {...node.data, hProperties: {...node.data?.hProperties, dataRequests: requests}};
        }
    };
}
