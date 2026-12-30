import {indexProgress, isLessonDone, type NextStepProgress} from '../../learning/journey/next-step.ts';
import type {CodeSnippet, CoursePackage} from '../../learning/content/preview-content';

/** A block opens only after its lesson is done: the first time the learner writes the construct by hand. */
export function findOpenSnippets(
    course: Pick<CoursePackage, 'modules' | 'snippets'>,
    progress: NextStepProgress,
): CodeSnippet[] {
    const state = indexProgress(progress);
    const doneLessonIds = new Set(
        course.modules
            .flatMap(module => module.lessons)
            .filter(lesson => isLessonDone(lesson, state))
            .map(lesson => lesson.id),
    );
    return course.snippets.filter(snippet => doneLessonIds.has(snippet.lessonId));
}

/** Gives the block lines of its own, so that it never splits the line under the cursor. `$0` is the last stop of Tab. */
export function placeSnippet(
    code: string,
    textBefore: string,
    textAfter: string,
): {template: string; atLineEnd: boolean} {
    if (textBefore.trim() === '') {
        return {template: code + (textAfter.trim() === '' ? '$0' : '$0\n'), atLineEnd: false};
    }
    const lineBreak = (textBefore + textAfter).trimEnd().endsWith('{') ? '\n    ' : '\n';
    return {template: lineBreak + code.replaceAll('\n', lineBreak) + '$0', atLineEnd: true};
}

/** The blocks are written as `${1:name}`, `$1` and `$0`; the editor wants the text in every place and `${}` as the last. */
export function toEditorTemplate(template: string): string {
    const texts = new Map([...template.matchAll(/\$\{(\d+):([^{}]*)\}/g)].map(([, number, text]) => [number, text]));
    return template.replace(/\$(\d+)/g, (_, number: string) =>
        number === '0' ? '${}' : `\${${number}:${texts.get(number) ?? ''}}`,
    );
}
