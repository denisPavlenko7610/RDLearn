export interface Quiz {
    question: string;
    options: {text: string; correct: boolean}[];
    explanation: string;
}

/** Parses a fenced `quiz` block: question lines, `- [ ]` / `- [x]` options, `>` explanation. */
export function parseQuiz(source: string): Quiz | null {
    const question: string[] = [];
    const options: Quiz['options'] = [];
    const explanation: string[] = [];

    for (const line of source.split(/\r?\n/).map(value => value.trim())) {
        const option = line.match(/^- \[([ x])\] (.+)$/);
        if (option) options.push({text: option[2], correct: option[1] === 'x'});
        else if (line.startsWith('>')) explanation.push(line.slice(1).trim());
        else if (line) question.push(line);
    }

    const correctCount = options.filter(option => option.correct).length;
    if (question.length === 0 || options.length < 2 || correctCount !== 1 || explanation.length === 0) return null;
    return {question: question.join(' '), options, explanation: explanation.join(' ')};
}
