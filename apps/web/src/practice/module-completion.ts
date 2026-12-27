import type {PreviewModule} from '../learning/content/preview-content';
import type {CheckAward} from '../learning/lessons/lesson-progress';
import type {RunnerResult} from '../../../../packages/runner-protocol/protocol.ts';

export function getModuleCompletion(
    module: PreviewModule | undefined,
    resultStatus: RunnerResult['status'] | undefined,
    awarded: CheckAward | undefined,
) {
    if (resultStatus !== 'passed' || !awarded || awarded.module <= 0) return undefined;
    return module?.completion;
}
