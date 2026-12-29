import type {StartAnswers} from '../infrastructure/progress/start-repository.ts';
import {isSubjectId, isTechnologyId, type SubjectId} from './technologies.ts';

function isNewcomer({language, experience}: StartAnswers): boolean {
    return language === 'none' || (language === undefined && experience === 'new');
}

/** What the learner knows out of `candidates`; undefined when the question is still open. */
export function findKnownSubjects(answers: StartAnswers, candidates: SubjectId[]): SubjectId[] | undefined {
    if (isNewcomer(answers)) return [];
    const answer = candidates.some(isTechnologyId)
        ? answers.technologies
        : answers.language === undefined
          ? undefined
          : [answers.language];
    return answer?.filter(isSubjectId).filter(id => candidates.includes(id));
}

/** The answers that make comparisons possible are not complete yet. A newcomer has nothing to add. */
export function hasOpenQuestions(answers: StartAnswers): boolean {
    return !isNewcomer(answers) && (answers.language === undefined || answers.technologies === undefined);
}
