export const maxEditorSourceLength = 32_000;

export function shouldRejectEditorValue(value: string, lastAcceptedValue: string): boolean {
    return value.length > maxEditorSourceLength && value.length > lastAcceptedValue.length;
}
