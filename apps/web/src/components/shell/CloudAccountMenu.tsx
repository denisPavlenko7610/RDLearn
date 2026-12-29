import {useCallback, useEffect, useId, useRef, useState} from 'react';
import {
    dismissSignInOffer,
    hasProgressToKeep,
    setSignInOfferVisible,
    shouldOfferSignIn,
} from '../../infrastructure/cloud/cloud-prompt';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {useCloudAccount} from '../../infrastructure/cloud/cloud-provider';
import type {AccountState, CloudAccount} from '../../infrastructure/cloud/cloud-account';
import {messages} from '../../locales/index.ts';
import {Button} from '../ui';
import '../../infrastructure/cloud/cloud-account.css';

const wideScreen = '(min-width: 781px)';

function describeState(state: AccountState): string {
    const text = messages.account;
    if (state.status === 'syncing' || state.status === 'deleting') return text.status[state.status];
    if (state.error) return text.errors[state.error];
    if (state.dirty || state.savedAt === null) return text.status.waiting;
    return text.savedAt(new Date(state.savedAt).toLocaleString('ru-RU', {dateStyle: 'short', timeStyle: 'short'}));
}

function SignInOffer({account, state}: {account: CloudAccount; state: AccountState}) {
    const text = messages.account;
    const busy = state.status === 'signing-in';
    return (
        <>
            <p>{text.offer}</p>
            <Button
                variant="primary"
                disabled={busy}
                onPointerEnter={account.prepare}
                onFocus={account.prepare}
                onClick={() => void account.signIn()}
            >
                {busy ? text.signingIn : text.signIn}
            </Button>
            {state.error && <p role="alert">{text.errors[state.error]}</p>}
            <p className="cloud-account-note">
                {text.whatIsSent} <a href="/privacy">{text.privacyLink}</a>
            </p>
        </>
    );
}

function AccountDetails({account, state}: {account: CloudAccount; state: AccountState}) {
    const text = messages.account;
    const busy = state.status === 'syncing' || state.status === 'deleting';

    if (state.status === 'other-account') {
        return (
            <>
                <p>{text.otherAccount}</p>
                <Button
                    variant="primary"
                    onClick={() => {
                        if (window.confirm(text.discardConfirmation)) void account.resolveOtherAccount('discard');
                    }}
                >
                    {text.discardLocal}
                </Button>
                <Button onClick={() => void account.resolveOtherAccount('merge')}>{text.mergeLocal}</Button>
                <Button onClick={() => void account.signOut()}>{text.signOut}</Button>
            </>
        );
    }

    return (
        <>
            <p role={state.error ? 'alert' : 'status'}>{describeState(state)}</p>
            <Button disabled={busy} onClick={() => void account.signOut()}>
                {text.signOut}
            </Button>
            <button
                type="button"
                className="cloud-account-delete"
                disabled={busy}
                onPointerEnter={account.prepare}
                onFocus={account.prepare}
                onClick={() => {
                    if (window.confirm(text.deleteConfirmation)) void account.deleteAccount();
                }}
            >
                {text.delete}
            </button>
        </>
    );
}

/**
 * Top bar button with a small window on the right: sign-in for guests, saving state for everyone else.
 * `offer` lets the window open by itself for a guest who already has progress to keep.
 */
export function CloudAccountMenu({offer}: {offer: boolean}) {
    const cloud = useCloudAccount();
    const database = useProgressDatabase();
    const [open, setOpen] = useState(false);
    const panelId = useId();
    const root = useRef<HTMLDivElement>(null);
    const toggle = useRef<HTMLButtonElement>(null);
    const signedOut = cloud?.state.status === 'signed-out';
    const needsAnswer = cloud?.state.status === 'other-account';

    useEffect(() => {
        const mayOffer = offer && signedOut && window.matchMedia(wideScreen).matches;
        if (!mayOffer || !shouldOfferSignIn(window.location.pathname)) return;
        let left = false;
        hasProgressToKeep(database).then(
            hasProgress => !left && hasProgress && setOpen(true),
            // Without readable progress there is nothing to offer.
            () => {},
        );
        return () => {
            left = true;
        };
        // Only the state at page load decides: signing out must not open the offer again.
        // oxlint-disable-next-line react/exhaustive-deps
    }, []);

    useEffect(() => {
        if (needsAnswer) setOpen(true);
    }, [needsAnswer]);

    const guest = signedOut || cloud?.state.status === 'signing-in';

    useEffect(() => {
        setSignInOfferVisible(open && guest);
        return () => setSignInOfferVisible(false);
    }, [open, guest]);

    const close = useCallback(() => {
        setOpen(false);
        if (guest) dismissSignInOffer();
    }, [guest]);

    // Safari does not focus a clicked button, so Escape has to be heard on the whole page.
    useEffect(() => {
        if (!open) return;
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || event.defaultPrevented) return;
            const focused = document.activeElement;
            close();
            if (!focused || focused === document.body || root.current?.contains(focused)) toggle.current?.focus();
        };
        document.addEventListener('keydown', closeOnEscape);
        return () => document.removeEventListener('keydown', closeOnEscape);
    }, [open, close]);

    if (!cloud) return null;
    const {account, state} = cloud;

    return (
        <div className="cloud-account" ref={root}>
            <button
                type="button"
                ref={toggle}
                className={'cloud-account-toggle' + (state.error || needsAnswer ? ' needs-attention' : '')}
                aria-expanded={open}
                aria-controls={panelId}
                title={guest ? undefined : (state.name ?? undefined)}
                onClick={() => (open ? close() : setOpen(true))}
            >
                {guest ? messages.account.open : messages.account.title}
            </button>
            <section
                id={panelId}
                className="card cloud-account-panel"
                aria-labelledby={panelId + '-title'}
                hidden={!open}
            >
                <header>
                    <h2 id={panelId + '-title'}>{guest ? messages.account.offerTitle : state.name}</h2>
                    <button
                        type="button"
                        className="cloud-account-close"
                        aria-label={messages.account.close}
                        title={messages.account.close}
                        onClick={close}
                    >
                        <span aria-hidden="true">×</span>
                    </button>
                </header>
                {guest ? (
                    <SignInOffer account={account} state={state} />
                ) : (
                    <AccountDetails account={account} state={state} />
                )}
            </section>
        </div>
    );
}
