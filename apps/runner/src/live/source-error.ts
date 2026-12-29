/** The code does not compile. The line belongs to the whole text of the learner. */
export class SourceError extends Error {
    readonly line?: number;

    constructor(message: string, line?: number) {
        super(message);
        this.line = line;
    }
}
