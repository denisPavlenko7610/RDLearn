import {useEffect, useMemo, useState} from 'react';
import {createDebouncedSave} from '../../infrastructure/progress/debounced-save';
import {DraftRepository} from '../../infrastructure/progress/draft-repository';
import {getProgressStorageErrorMessage, isQuotaExceededError} from '../../infrastructure/progress/storage-error';
import type {ProgressDatabase} from '../../infrastructure/progress/database';
import {messages} from '../../locales/index.ts';

export type SaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error' | 'quota-exceeded';

export interface UseDraftOptions {
    database: ProgressDatabase;
    exerciseId: string;
    revision: number;
    initialCode: string;
    /** A saved draft equal to this text is replaced by initialCode. */
    obsoleteCode?: string;
}

export interface UseDraftReturn {
    source: string;
    setSource: (source: string) => void;
    draftLoaded: boolean;
    saveStatus: SaveStatus;
    progressError: string | null;
    resetToInitial: () => void;
}

export function useDraft(options: UseDraftOptions): UseDraftReturn {
    const {database, exerciseId, revision, initialCode, obsoleteCode} = options;

    const [source, setSourceState] = useState(initialCode);
    const [draftLoaded, setDraftLoaded] = useState(false);
    // Opening an exercise is not work: only an edited draft marks it as started.
    const [edited, setEdited] = useState(false);
    const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
    const [progressError, setProgressError] = useState<string | null>(null);

    const draftRepository = useMemo(() => new DraftRepository(database), [database]);

    const debouncedSave = useMemo(
        () =>
            createDebouncedSave(
                async (draft: {
                    source: string;
                    onStatus: (status: 'saving' | 'saved' | 'error' | 'quota-exceeded') => void;
                }) => {
                    draft.onStatus('saving');
                    try {
                        await draftRepository.save(exerciseId, revision, draft.source);
                        draft.onStatus('saved');
                    } catch (error) {
                        draft.onStatus(isQuotaExceededError(error) ? 'quota-exceeded' : 'error');
                    }
                },
            ),
        [draftRepository, exerciseId, revision],
    );

    // Load draft on mount
    useEffect(() => {
        let active = true;
        void draftRepository
            .get(exerciseId)
            .then(draft => {
                if (active && draft && draft.source !== obsoleteCode) setSourceState(draft.source);
            })
            .catch(error => {
                if (active) {
                    setSaveStatus('error');
                    setProgressError(getProgressStorageErrorMessage(error, messages.practice.loadDraftError));
                }
            })
            .finally(() => {
                if (active) setDraftLoaded(true);
            });
        return () => {
            active = false;
        };
    }, [draftRepository, exerciseId, obsoleteCode]);

    // Autosave on source change
    useEffect(() => {
        if (!draftLoaded || !edited) return;
        let active = true;
        debouncedSave.schedule({
            source,
            onStatus: status => {
                if (active) setSaveStatus(status);
            },
        });
        return () => {
            active = false;
        };
    }, [debouncedSave, draftLoaded, edited, source]);

    useEffect(() => () => debouncedSave.flush(), [debouncedSave]);

    const setSource = (newSource: string) => {
        setSourceState(newSource);
        setEdited(true);
        setSaveStatus('pending');
    };

    const resetToInitial = () => {
        setSourceState(initialCode);
        setEdited(true);
        setSaveStatus('pending');
    };

    return {
        source,
        setSource,
        draftLoaded,
        saveStatus,
        progressError,
        resetToInitial,
    };
}
