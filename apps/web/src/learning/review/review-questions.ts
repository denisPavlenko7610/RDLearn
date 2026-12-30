import {parseAsk, type Ask} from '../lessons/activities/ask.ts';
import {parseFill, parsePredict, type Fill, type Predict} from '../lessons/activities/light-steps.ts';
import {readQuestionBlocks, type QuestionBlock} from '../lessons/activities/question-blocks.ts';
import {parseQuiz, type Quiz} from '../lessons/activities/quiz.ts';

export type ReviewQuestion =
    | {id: string; kind: 'quiz'; quiz: Quiz}
    | {id: string; kind: 'predict'; predict: Predict}
    | {id: string; kind: 'fill'; fill: Fill}
    | {id: string; kind: 'ask'; ask: Ask};

function parseQuestion(id: string, {kind, source}: QuestionBlock): ReviewQuestion | null {
    if (kind === 'quiz') {
        const quiz = parseQuiz(source);
        return quiz && {id, kind, quiz};
    }
    if (kind === 'predict') {
        const predict = parsePredict(source);
        return predict && {id, kind, predict};
    }
    if (kind === 'ask') {
        const ask = parseAsk(source);
        return ask && {id, kind, ask};
    }
    const fill = parseFill(source);
    return fill && {id, kind, fill};
}

/** Questions of a lesson that can be asked again. Blocks without an ID stay only in the lesson. */
export function readReviewQuestions(markdown: string): ReviewQuestion[] {
    return readQuestionBlocks(markdown).flatMap(block => (block.id && parseQuestion(block.id, block)) || []);
}
