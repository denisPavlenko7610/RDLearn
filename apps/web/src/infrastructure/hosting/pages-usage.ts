export interface PagesProjectUsage {
    files: number;
    bytes: number;
}

export interface PagesUsage {
    fileLimit: number;
    projects: {
        web: PagesProjectUsage;
        runner: PagesProjectUsage;
    };
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function parseProject(value: unknown): PagesProjectUsage | null {
    if (!isRecord(value)) return null;
    const {files, bytes} = value;
    if (!Number.isSafeInteger(files) || (files as number) < 1) return null;
    if (!Number.isSafeInteger(bytes) || (bytes as number) < 0) return null;
    return {files: files as number, bytes: bytes as number};
}

export function parsePagesUsage(value: unknown): PagesUsage | null {
    if (!isRecord(value) || !isRecord(value.projects)) return null;
    const {fileLimit} = value;
    const web = parseProject(value.projects.web);
    const runner = parseProject(value.projects.runner);
    if (!Number.isSafeInteger(fileLimit) || (fileLimit as number) < 1 || !web || !runner) return null;
    return {fileLimit: fileLimit as number, projects: {web, runner}};
}

export async function loadPagesUsage(signal?: AbortSignal): Promise<PagesUsage | null> {
    try {
        const response = await fetch('/release.json', {signal});
        if (!response.ok) return null;
        const manifest = (await response.json()) as {pagesUsage?: unknown};
        return parsePagesUsage(manifest.pagesUsage);
    } catch {
        return null;
    }
}
