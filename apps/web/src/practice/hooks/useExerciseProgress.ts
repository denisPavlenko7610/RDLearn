import {useEffect, useState} from 'react';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import type {ProgressDatabase, ExerciseAttempt} from '../../infrastructure/progress/database';
import {
    loadLessonCheck,
    markExerciseHintsViewed,
    markExerciseSolutionViewed,
    saveLessonCheck,
    type CheckAward,
} from '../../learning/lessons/lesson-progress';
import {getProgressStorageErrorMessage} from '../../infrastructure/progress/storage-error';
import type {PreviewExercise} from '../../learning/content/preview-content';
import {messages} from '../../locales/index.ts';

export interface UseExerciseProgressOptions {
    database: ProgressDatabase;
    exercise?: PreviewExercise;
}

export interface SavedCheck {
    awarded?: CheckAward;
    latest?: ExerciseAttempt;
    xp: number;
    attempts: number;
    solutionViewed: boolean;
}

export interface UseExerciseProgressReturn {
    savedCheck?: SavedCheck;
    solutionProgress: {
        exerciseId: string;
        loaded: boolean;
        viewed: boolean;
    } | null;
    solutionVisible: boolean;
    solutionProgressLoaded: boolean;
    hintProgressLoaded: boolean;
    shownHints: number;
    progressError: string | null;
    revealHint: () => boolean;
    revealSolution: () => void;
    hideSolution: () => void;
    /** Resolves to the saved check, or to nothing when it could not be saved. */
    recordAttempt: (
        attempt: ExerciseAttempt,
        source: string,
    ) => Promise<Awaited<ReturnType<typeof saveLessonCheck>> | undefined>;
    clearProgressError: () => void;
}

export function useExerciseProgress(options: UseExerciseProgressOptions): UseExerciseProgressReturn {
    const {database, exercise} = options;
    const progressRevision = useProgressRevision();

    const [savedCheck, setSavedCheck] = useState<SavedCheck>();
    const [solutionProgress, setSolutionProgress] = useState<{
        exerciseId: string;
        loaded: boolean;
        viewed: boolean;
    } | null>(null);
    const [hintProgress, setHintProgress] = useState<{exerciseId: string; loaded: boolean; viewed: number} | null>(
        null,
    );
    const [progressError, setProgressError] = useState<string | null>(null);

    const solutionVisible = solutionProgress?.exerciseId === exercise?.id && solutionProgress?.viewed === true;
    const solutionProgressLoaded =
        !exercise || (solutionProgress?.exerciseId === exercise.id && solutionProgress.loaded);
    const hintProgressLoaded = !exercise || (hintProgress?.exerciseId === exercise.id && hintProgress.loaded);
    const shownHints =
        exercise && hintProgress?.exerciseId === exercise.id ? Math.min(hintProgress.viewed, exercise.hints.length) : 0;

    // Load lesson check on mount / exercise change
    useEffect(() => {
        if (!exercise) return;
        let active = true;
        void loadLessonCheck(database, exercise)
            .then(check => {
                if (active) {
                    setSavedCheck(check);
                    setSolutionProgress({exerciseId: exercise.id, loaded: true, viewed: check.solutionViewed});
                    setHintProgress({exerciseId: exercise.id, loaded: true, viewed: check.hintsViewed});
                }
            })
            .catch(() => {
                if (active) {
                    setProgressError(messages.practice.loadCheckError);
                    setSolutionProgress({exerciseId: exercise.id, loaded: true, viewed: false});
                    setHintProgress({exerciseId: exercise.id, loaded: true, viewed: 0});
                }
            });
        return () => {
            active = false;
        };
    }, [exercise, database, progressRevision]);

    const revealHint = () => {
        if (!exercise || !hintProgressLoaded) return false;
        const current = hintProgress?.exerciseId === exercise.id ? hintProgress.viewed : 0;
        const next = Math.min(current + 1, exercise.hints.length);
        if (next <= current) return false;

        setHintProgress({exerciseId: exercise.id, loaded: true, viewed: next});
        setProgressError(null);
        void markExerciseHintsViewed(database, exercise, next)
            .then(progress => {
                setHintProgress(previous =>
                    previous?.exerciseId === exercise.id
                        ? {...previous, viewed: Math.min(progress.hintsViewed ?? next, exercise.hints.length)}
                        : previous,
                );
            })
            .catch(error =>
                setProgressError(getProgressStorageErrorMessage(error, messages.practice.saveHintViewError)),
            );
        return true;
    };

    const revealSolution = () => {
        if (!exercise || !solutionProgressLoaded || solutionVisible) return;
        setSolutionProgress({exerciseId: exercise.id, loaded: true, viewed: true});
        setProgressError(null);
        void markExerciseSolutionViewed(database, exercise)
            .then(progress => {
                setSavedCheck(current => ({
                    awarded: current?.awarded,
                    latest: current?.latest,
                    xp: current?.xp ?? 0,
                    attempts: progress.attempts,
                    solutionViewed: progress.solutionViewed,
                }));
            })
            .catch(error =>
                setProgressError(getProgressStorageErrorMessage(error, messages.practice.saveSolutionViewError)),
            );
    };

    const hideSolution = () => {
        if (!exercise) return;
        setSolutionProgress(current => (current?.exerciseId === exercise.id ? {...current, viewed: false} : current));
    };

    const recordAttempt = async (attempt: ExerciseAttempt, source: string) => {
        if (!exercise) return;
        setProgressError(null);
        try {
            const check = await saveLessonCheck(database, exercise, attempt, source);
            setSavedCheck(check);
            return check;
        } catch (error) {
            setProgressError(getProgressStorageErrorMessage(error, messages.practice.saveCheckError));
        }
    };

    const clearProgressError = () => setProgressError(null);

    return {
        savedCheck,
        solutionProgress,
        solutionVisible,
        solutionProgressLoaded,
        hintProgressLoaded,
        shownHints,
        progressError,
        revealHint,
        revealSolution,
        hideSolution,
        recordAttempt,
        clearProgressError,
    };
}
