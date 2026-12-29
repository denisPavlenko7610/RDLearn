import {useEffect, useId, useRef, useState} from 'react';
import {Button} from '../../components/ui';
import {useCloudAccount} from '../../infrastructure/cloud/cloud-provider';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {StartRepository, type StartAnswers} from '../../infrastructure/progress/start-repository';
import {getProgressStorageErrorMessage} from '../../infrastructure/progress/storage-error';
import {messages} from '../../locales/index.ts';
import {hasOpenQuestions} from '../known-subjects.ts';
import {KnownPicker} from './KnownPicker';
import {useStartAnswers} from './useStartAnswers';
import './known-offer.css';

const dismissedKey = 'rdlearn.known-offer-dismissed';

function wasDismissed(): boolean {
    try {
        return window.localStorage.getItem(dismissedKey) !== null;
    } catch {
        return false;
    }
}

function rememberDismissal(): void {
    try {
        window.localStorage.setItem(dismissedKey, '1');
    } catch {
        // Without storage the window may open again after a reload.
    }
}

/**
 * Asks about known languages and frameworks once, right after the sign-in: the cloud copy has been read by then,
 * so nobody answers twice and the answer is saved in the account.
 */
export function KnownOffer({quiet}: {quiet: boolean}) {
    const saved = useStartAnswers();
    const state = useCloudAccount()?.state;
    const signedIn = (state?.status === 'idle' || state?.status === 'syncing') && state.name !== null && state.savedAt !== null;
    const [open, setOpen] = useState(false);
    const [closed, setClosed] = useState(wasDismissed);
    // Syncing goes on in the background and must not close a window the learner is reading.
    if (!open && !closed && !quiet && signedIn && saved && hasOpenQuestions(saved)) setOpen(true);
    if (!open || !saved) return null;
    return (
        <KnownDialog
            saved={saved}
            onClose={() => {
                rememberDismissal();
                setClosed(true);
                setOpen(false);
            }}
        />
    );
}

function KnownDialog({saved, onClose}: {saved: StartAnswers; onClose: () => void}) {
    const database = useProgressDatabase();
    const [change, setChange] = useState<StartAnswers>({});
    const [error, setError] = useState<string | null>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const text = messages.start.knownOffer;
    const answers = {...saved, ...change};

    useEffect(() => dialog.current?.showModal(), []);

    async function save() {
        try {
            const {language, experience, technologies = []} = answers;
            await new StartRepository(database).save({language, experience, technologies});
            onClose();
        } catch (reason) {
            setError(getProgressStorageErrorMessage(reason, messages.start.saveError));
        }
    }

    return (
        <dialog className="known-offer" ref={dialog} aria-labelledby={titleId} onClose={onClose}>
            <h2 id={titleId}>{text.title}</h2>
            <p>{text.text}</p>
            <KnownPicker answers={answers} onChange={next => setChange(current => ({...current, ...next}))} />
            {error && <p role="alert">{error}</p>}
            <div className="known-offer-actions">
                <Button onClick={onClose}>{text.later}</Button>
                <Button
                    variant="primary"
                    disabled={answers.language === undefined && answers.experience !== 'new'}
                    onClick={() => void save()}
                >
                    {text.save}
                </Button>
            </div>
        </dialog>
    );
}
