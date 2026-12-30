export interface TestStep {
    title: string;
    depth: number;
    failed: boolean;
    /** Its stack knows the line of the test. */
    origin: Error;
}

/** What the test did, in order: the list under its name replaces the trace viewer. */
export class StepLog {
    steps: TestStep[] = [];
    #depth = 0;
    /** Tells what the test is doing right now. */
    onStep: (title: string) => void = () => {};

    clear() {
        this.steps = [];
        this.#depth = 0;
    }

    async run<T>(title: string, action: () => T | Promise<T>): Promise<T> {
        const step: TestStep = {title, depth: this.#depth, failed: false, origin: new Error(title)};
        this.steps.push(step);
        this.#depth++;
        this.onStep(title);
        try {
            return await action();
        } catch (error) {
            step.failed = true;
            throw error;
        } finally {
            this.#depth--;
        }
    }
}
