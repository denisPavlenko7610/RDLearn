import type {ExerciseAttempt, ExerciseProgress, ExerciseTestResult, ProgressDatabase} from './database';

export class ExerciseProgressRepository {
    private readonly database: ProgressDatabase;

    constructor(database: ProgressDatabase) {
        this.database = database;
    }

    get(exerciseId: string): Promise<ExerciseProgress | undefined> {
        return this.database.exerciseProgress.get(exerciseId);
    }

    listAttempts(exerciseId: string): Promise<ExerciseAttempt[]> {
        return this.database.exerciseAttempts.where('exerciseId').equals(exerciseId).sortBy('recordedAt');
    }

    async recordAttempt(attempt: ExerciseAttempt): Promise<void> {
        const {requestId, exerciseId, contentRevision, recordedAt, status, testResult} = attempt;
        const {exerciseProgress, exerciseAttempts} = this.database;

        await this.database.transaction('rw', exerciseProgress, exerciseAttempts, async () => {
            if (await exerciseAttempts.get(requestId)) return;

            validateTestResult(status, testResult);

            const progress: ExerciseProgress = (await exerciseProgress.get(exerciseId)) ?? {
                exerciseId,
                contentRevision,
                attempts: 0,
                solutionViewed: false,
            };
            preserveCompletionRevision(progress);
            progress.contentRevision = Math.max(progress.contentRevision, contentRevision);
            progress.attempts += 1;

            const savedAttempt: ExerciseAttempt = {requestId, exerciseId, contentRevision, recordedAt, status};
            if (testResult) {
                const result = {passedTests: testResult.passedTests, totalTests: testResult.totalTests};
                savedAttempt.testResult = result;
                const best = progress.bestResult;
                if (!best || result.passedTests / result.totalTests > best.passedTests / best.totalTests) {
                    progress.bestResult = result;
                }
            }

            await exerciseAttempts.add(savedAttempt);
            await exerciseProgress.put(progress);
        });
    }

    async markSolutionViewed(exerciseId: string, contentRevision: number): Promise<ExerciseProgress> {
        const {exerciseProgress} = this.database;
        return this.database.transaction('rw', exerciseProgress, async () => {
            const progress: ExerciseProgress = (await exerciseProgress.get(exerciseId)) ?? {
                exerciseId,
                contentRevision,
                attempts: 0,
                solutionViewed: false,
            };
            preserveCompletionRevision(progress);
            progress.contentRevision = Math.max(progress.contentRevision, contentRevision);
            progress.solutionViewed = true;
            await exerciseProgress.put(progress);
            return progress;
        });
    }

    async markHintsViewed(exerciseId: string, contentRevision: number, hintsViewed: number): Promise<ExerciseProgress> {
        if (!Number.isSafeInteger(hintsViewed) || hintsViewed < 0) {
            throw new RangeError('The number of viewed hints must be a non-negative integer.');
        }

        const {exerciseProgress} = this.database;
        return this.database.transaction('rw', exerciseProgress, async () => {
            const progress: ExerciseProgress = (await exerciseProgress.get(exerciseId)) ?? {
                exerciseId,
                contentRevision,
                attempts: 0,
                solutionViewed: false,
            };
            preserveCompletionRevision(progress);
            progress.contentRevision = Math.max(progress.contentRevision, contentRevision);
            progress.hintsViewed = Math.max(progress.hintsViewed ?? 0, hintsViewed);
            await exerciseProgress.put(progress);
            return progress;
        });
    }
}

function preserveCompletionRevision(progress: ExerciseProgress): void {
    if (progress.completedAt !== undefined && progress.completedRevision === undefined) {
        progress.completedRevision = progress.contentRevision;
    }
}

function validateTestResult(status: ExerciseAttempt['status'], result: ExerciseTestResult | undefined): void {
    const ranTests = status === 'passed' || status === 'failed-tests';
    if (ranTests !== (result !== undefined)) {
        throw new RangeError('A test result is required only for attempts that ran tests.');
    }
    if (result) {
        const {passedTests, totalTests} = result;
        if (
            !Number.isSafeInteger(totalTests) ||
            totalTests < 1 ||
            !Number.isSafeInteger(passedTests) ||
            passedTests < 0 ||
            passedTests > totalTests
        ) {
            throw new RangeError('Invalid attempt test counts.');
        }
        if ((status === 'passed') !== (passedTests === totalTests)) {
            throw new RangeError('Attempt status does not match its test counts.');
        }
    }
}
