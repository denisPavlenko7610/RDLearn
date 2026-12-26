import {useEffect, useMemo, useState} from 'react';
import {BookmarkRepository} from '../../infrastructure/progress/bookmark-repository';
import type {BookmarkTargetType} from '../../infrastructure/progress/database';
import {getProgressStorageErrorMessage} from '../../infrastructure/progress/storage-error';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';

type BookmarkState = {key: string; bookmarked: boolean; pending: boolean; error: string | null};

export function BookmarkToggle({targetType, targetId}: {targetType: BookmarkTargetType; targetId: string}) {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const repository = useMemo(() => new BookmarkRepository(database), [database]);
    const key = JSON.stringify([targetType, targetId]);
    const [state, setState] = useState<BookmarkState>();
    const currentState = state?.key === key ? state : undefined;

    useEffect(() => {
        let active = true;
        void repository
            .isBookmarked(targetType, targetId)
            .then(bookmarked => {
                if (active) setState({key, bookmarked, pending: false, error: null});
            })
            .catch(error => {
                if (active) {
                    setState({
                        key,
                        bookmarked: false,
                        pending: false,
                        error: getProgressStorageErrorMessage(error, messages.bookmarkToggle.loadError),
                    });
                }
            });
        return () => {
            active = false;
        };
    }, [key, repository, targetId, targetType, progressRevision]);

    async function toggleBookmark() {
        if (!currentState || currentState.pending) return;
        setState({...currentState, pending: true, error: null});
        try {
            const bookmarked = await repository.toggle(targetType, targetId);
            setState({key, bookmarked, pending: false, error: null});
        } catch (error) {
            setState({
                ...currentState,
                pending: false,
                error: getProgressStorageErrorMessage(error, messages.bookmarkToggle.saveError),
            });
        }
    }

    return (
        <div className="bookmark-control">
            <Button
                className="bookmark-toggle"
                type="button"
                aria-pressed={currentState?.bookmarked ?? false}
                disabled={!currentState || currentState.pending}
                onClick={toggleBookmark}
            >
                {currentState?.bookmarked ? messages.bookmarkToggle.remove : messages.bookmarkToggle.add}
            </Button>
            {currentState?.error && <span role="alert">{currentState.error}</span>}
        </div>
    );
}
