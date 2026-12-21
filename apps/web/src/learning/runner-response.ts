export function isCurrentRunnerResponse(activeRequestId: string | null | undefined, responseId: unknown): boolean {
    return activeRequestId !== null && activeRequestId !== undefined && responseId === activeRequestId;
}
