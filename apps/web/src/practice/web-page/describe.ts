import {messages} from '../../locales/index.ts';
import type {PageProblem} from '../../../../../packages/live-page/goals.ts';

export function describePageProblem(problem: PageProblem): string {
    const text = messages.practice.webPage;
    switch (problem.kind) {
        case 'missing':
            return text.missing;
        case 'count':
            return text.count(problem.found);
        case 'style':
            return text.style(problem.property, problem.actual);
        case 'layout':
            return text.layout;
        case 'step':
            return text.step(problem.step);
        case 'error':
            return text.error(problem.message);
    }
}
