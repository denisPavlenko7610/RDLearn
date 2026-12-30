import {useSyncExternalStore} from 'react';
import type {RunnerLanguage} from '../../../../../packages/runner-protocol/languages.ts';
import type {LessonPreview, PreviewExercise} from './preview-content.ts';

const storageKey = 'rdlearn.course-language';
const listeners = new Set<() => void>();
/** Keeps the choice of this visit when the browser storage is unavailable. */
let current: string | null = read();

function read(): string | null {
    try {
        return typeof window === 'undefined' ? null : window.localStorage.getItem(storageKey);
    } catch {
        return null;
    }
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
}

/** Patterns and algorithms are the same in every language, so one choice serves all such courses. */
export function useCourseLanguage(): [string | null, (language: RunnerLanguage) => void] {
    const chosen = useSyncExternalStore(subscribe, () => current);
    const choose = (language: RunnerLanguage) => {
        current = language;
        try {
            window.localStorage.setItem(storageKey, language);
        } catch {
            // The choice lives until the page is closed.
        }
        listeners.forEach(listener => listener());
    };
    return [chosen, choose];
}

export function listLessonLanguages({language, languages = {}}: LessonPreview): RunnerLanguage[] {
    return language ? [language, ...(Object.keys(languages) as RunnerLanguage[])] : [];
}

export function lessonInLanguage(lesson: LessonPreview, language: string | null): LessonPreview {
    const markdown = language ? lesson.languages?.[language as RunnerLanguage] : undefined;
    return markdown === undefined ? lesson : {...lesson, markdown, language: language as RunnerLanguage};
}

export function exerciseInLanguage(exercise: PreviewExercise, language: string | null): PreviewExercise {
    const version = language ? exercise.languages?.[language as RunnerLanguage] : undefined;
    return version ? {...exercise, ...version, language: language as RunnerLanguage} : exercise;
}

/** Every language of an exercise has its own draft; the language in which the exercise was written keeps the plain ID. */
export function draftId({id, language}: Pick<PreviewExercise, 'id' | 'language'>, own: string): string {
    return language === own ? id : `${id}@${language}`;
}

export function exerciseOfDraft(id: string): string {
    return id.split('@')[0];
}
