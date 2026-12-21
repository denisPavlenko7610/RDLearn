export const maxStdinLength = 32_000;

export function isStdinWithinLimit(stdin: unknown): stdin is string {
    return typeof stdin === 'string' && stdin.length <= maxStdinLength;
}

export function splitStdinLines(stdin: string): string[] {
    if (stdin.length === 0) return [];

    const lines = stdin.split(/\r\n|\n|\r/);
    if (stdin.endsWith('\n') || stdin.endsWith('\r')) lines.pop();
    return lines;
}

export function encodeStdinLine(line: string): string {
    const bytes = new TextEncoder().encode(line);
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    return btoa(binary);
}