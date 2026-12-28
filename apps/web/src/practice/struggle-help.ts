import type {RunnerResult} from '../../../../packages/runner-protocol/protocol.ts';

export type StruggleHelpStep = 'goal' | 'diagnosis' | 'hint' | 'retry';

export function isStruggleFailureStatus(result: {
    status: RunnerResult['status'];
    environmentFailure?: boolean;
}): boolean {
    if (result.environmentFailure) return false;
    return (
        result.status === 'failed-tests' ||
        result.status === 'compile-error' ||
        result.status === 'runtime-error' ||
        result.status === 'timeout'
    );
}

export function nextStruggleHelpStep(step: StruggleHelpStep): StruggleHelpStep {
    switch (step) {
        case 'goal':
            return 'diagnosis';
        case 'diagnosis':
            return 'hint';
        case 'hint':
            return 'retry';
        case 'retry':
            return 'retry';
    }
}
