export interface AnswerLine {
    kind?: 'request' | 'good' | 'moved' | 'bad' | 'log';
    text: string;
}

/** Finds the requests and the statuses in the output of an ASP.NET Core example. */
export function splitAnswers(output: string): AnswerLine[] {
    let expectsStatus = false;
    return output.split(/(?<=\n)/).map(text => {
        if (/^(?:GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS) \/.*\s*$/.test(text)) {
            expectsStatus = true;
            return {kind: 'request', text};
        }
        if (/^(?:info|warn|fail|dbug|trce|crit): /.test(text)) return {kind: 'log', text};
        const status = expectsStatus && /^([1-5])\d\d\b/.exec(text);
        if (!status) return {text};
        expectsStatus = false;
        return {kind: status[1] === '3' ? 'moved' : status[1] < '3' ? 'good' : 'bad', text};
    });
}
