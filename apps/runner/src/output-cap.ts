export const maxStdoutLength = 16_384;
export const maxStderrLength = 4_096;
export const outputTruncatedMarker = '\n[output truncated]';

export function capOutput(output: string, limit: number) {
    if (output.length <= limit) return output;
    if (limit <= outputTruncatedMarker.length) return outputTruncatedMarker.slice(0, limit);
    return output.slice(0, limit - outputTruncatedMarker.length) + outputTruncatedMarker;
}