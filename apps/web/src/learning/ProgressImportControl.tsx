import {useRef, useState, type ChangeEvent} from 'react';
import {Button, TextInput} from '../components/ui';
import {messages} from '../locales/index.ts';
import {parseProgressImport} from '../infrastructure/progress/progress-import';
import {
    createProgressImportPreview,
    type ProgressImportPreview,
} from '../infrastructure/progress/progress-import-preview';
import {createProgressExport} from '../infrastructure/progress/progress-export';
import type {ProgressExport} from '../infrastructure/progress/database';
import {
    mergeProgressImport,
    type DraftConflictPolicy,
    type ProgressMergeResult,
} from '../infrastructure/progress/progress-import-merge';
import {replaceProgressImport} from '../infrastructure/progress/progress-import-replace';
import {getProgressStorageErrorMessage} from '../infrastructure/progress/storage-error';
import {useProgressDatabase} from '../progress-provider';

type ImportState =
    | {status: 'idle' | 'checking' | 'merging' | 'replacing'}
    | {status: 'invalid'}
    | {status: 'error'; message: string}
    | {
          status: 'preview';
          preview: ProgressImportPreview;
          imported: ProgressExport;
          draftConflictPolicy: DraftConflictPolicy | null;
          mergeError?: string;
          replaceConfirmation?: boolean;
          replaceError?: string;
      }
    | {status: 'merged' | 'replaced'; result: ProgressMergeResult};

export function ProgressImportControl() {
    const database = useProgressDatabase();
    const [state, setState] = useState<ImportState>({status: 'idle'});
    const latestRequest = useRef(0);

    async function validateFile(event: ChangeEvent<HTMLInputElement>) {
        const input = event.currentTarget;
        const file = input.files?.[0];
        if (!file) return;

        const request = ++latestRequest.current;
        setState({status: 'checking'});

        let imported: ProgressExport;
        try {
            imported = parseProgressImport(await file.text());
        } catch {
            if (request === latestRequest.current) setState({status: 'invalid'});
            if (request === latestRequest.current) input.value = '';
            return;
        }

        try {
            const local = await createProgressExport(database);
            if (request === latestRequest.current) {
                setState({
                    status: 'preview',
                    preview: createProgressImportPreview(local.records, imported.records),
                    imported,
                    draftConflictPolicy: null,
                });
            }
        } catch (error) {
            if (request === latestRequest.current) {
                setState({
                    status: 'error',
                    message: getProgressStorageErrorMessage(error, messages.progressImport.unreadableLocalData),
                });
            }
        } finally {
            if (request === latestRequest.current) input.value = '';
        }
    }

    async function applyMerge() {
        if (state.status !== 'preview') return;
        const currentState = state;
        const hasDraftConflicts =
            (currentState.preview.rows.find(row => row.store === 'drafts')?.changedCount ?? 0) > 0;
        if (hasDraftConflicts && currentState.draftConflictPolicy === null) return;

        setState({status: 'merging'});
        try {
            const result = await mergeProgressImport(
                database,
                currentState.imported,
                currentState.draftConflictPolicy ?? 'keep-local',
            );
            setState({status: 'merged', result});
        } catch (error) {
            setState({
                ...currentState,
                mergeError: getProgressStorageErrorMessage(error, messages.progressImport.mergeError),
            });
        }
    }

    function requestReplaceConfirmation() {
        if (state.status !== 'preview') return;
        setState({...state, replaceConfirmation: true, replaceError: undefined});
    }

    function cancelReplace() {
        if (state.status !== 'preview') return;
        setState({...state, replaceConfirmation: false, replaceError: undefined});
    }

    async function applyReplace() {
        if (state.status !== 'preview' || !state.replaceConfirmation) return;
        const currentState = state;
        setState({status: 'replacing'});
        try {
            const result = await replaceProgressImport(database, currentState.imported);
            setState({status: 'replaced', result});
        } catch (error) {
            setState({
                ...currentState,
                replaceConfirmation: true,
                replaceError: getProgressStorageErrorMessage(error, messages.progressImport.replaceError),
            });
        }
    }

    const draftConflictCount =
        state.status === 'preview' ? (state.preview.rows.find(row => row.store === 'drafts')?.changedCount ?? 0) : 0;

    return (
        <div className="progress-import">
            <label htmlFor="progress-import-file">{messages.progressImport.label}</label>
            <TextInput
                id="progress-import-file"
                type="file"
                accept=".json,application/json"
                onChange={validateFile}
                disabled={state.status === 'merging' || state.status === 'replacing'}
            />
            {state.status === 'checking' && <p role="status">{messages.progressImport.checking}</p>}
            {state.status === 'merging' && <p role="status">{messages.progressImport.merging}</p>}
            {state.status === 'replacing' && <p role="status">{messages.progressImport.replacing}</p>}
            {state.status === 'merged' && <p role="status">{messages.progressImport.merged(state.result.totalXp)}</p>}
            {state.status === 'replaced' && (
                <p role="status">{messages.progressImport.replaced(state.result.totalXp)}</p>
            )}
            {state.status === 'invalid' && <p role="alert">{messages.progressImport.invalid}</p>}
            {state.status === 'error' && (
                <p role="alert">
                    {state.message} {messages.progressImport.unchanged}
                </p>
            )}
            {state.status === 'preview' && (
                <section className="progress-import__preview" aria-labelledby="progress-import-preview-title">
                    <h3 id="progress-import-preview-title">{messages.progressImport.previewTitle}</h3>
                    <p role="status">
                        {messages.progressImport.comparisonSummary(
                            state.preview.totals.localCount,
                            state.preview.totals.fileCount,
                            state.preview.totals.newInFileCount,
                            state.preview.totals.onlyInBrowserCount,
                            state.preview.totals.changedCount,
                        )}
                    </p>
                    {draftConflictCount > 0 && (
                        <fieldset className="progress-import__draft-conflicts">
                            <legend>{messages.progressImport.draftConflicts(draftConflictCount)}</legend>
                            <label>
                                <input
                                    type="radio"
                                    name="draft-conflict-policy"
                                    checked={state.draftConflictPolicy === 'keep-local'}
                                    onChange={() =>
                                        setState(current =>
                                            current.status === 'preview'
                                                ? {
                                                      ...current,
                                                      draftConflictPolicy: 'keep-local',
                                                      mergeError: undefined,
                                                  }
                                                : current,
                                        )
                                    }
                                />
                                {messages.progressImport.keepLocalDrafts}
                            </label>
                            <label>
                                <input
                                    type="radio"
                                    name="draft-conflict-policy"
                                    checked={state.draftConflictPolicy === 'use-file'}
                                    onChange={() =>
                                        setState(current =>
                                            current.status === 'preview'
                                                ? {
                                                      ...current,
                                                      draftConflictPolicy: 'use-file',
                                                      mergeError: undefined,
                                                  }
                                                : current,
                                        )
                                    }
                                />
                                {messages.progressImport.useFileDrafts}
                            </label>
                        </fieldset>
                    )}
                    <div className="progress-import__table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th scope="col">{messages.progressImport.tableHeaders.store}</th>
                                    <th scope="col">{messages.progressImport.tableHeaders.browser}</th>
                                    <th scope="col">{messages.progressImport.tableHeaders.file}</th>
                                    <th scope="col">{messages.progressImport.tableHeaders.newKeys}</th>
                                    <th scope="col">{messages.progressImport.tableHeaders.browserOnly}</th>
                                    <th scope="col">{messages.progressImport.tableHeaders.sameKey}</th>
                                    <th scope="col">{messages.progressImport.tableHeaders.changed}</th>
                                    <th scope="col">{messages.progressImport.tableHeaders.unchanged}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {state.preview.rows.map(row => (
                                    <tr key={row.store}>
                                        <th scope="row">{messages.progressImport.storeLabels[row.store]}</th>
                                        <td>{row.localCount}</td>
                                        <td>{row.fileCount}</td>
                                        <td>{row.newInFileCount}</td>
                                        <td>{row.onlyInBrowserCount}</td>
                                        <td>{row.matchingKeyCount}</td>
                                        <td>{row.changedCount}</td>
                                        <td>{row.unchangedCount}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {state.replaceConfirmation ? (
                        <div className="progress-import__replace-confirmation">
                            <p role="alert">{messages.progressImport.replaceWarning}</p>
                            {state.replaceError && (
                                <p role="alert">
                                    {state.replaceError} {messages.progressImport.previousStatePreserved}
                                </p>
                            )}
                            <div>
                                <Button variant="stop" onClick={() => void applyReplace()}>
                                    {messages.progressImport.confirmReplace}
                                </Button>
                                <Button onClick={cancelReplace}>{messages.progressImport.cancel}</Button>
                            </div>
                        </div>
                    ) : (
                        <>
                            {state.mergeError && (
                                <p role="alert">
                                    {state.mergeError} {messages.progressImport.savedStateUnchanged}
                                </p>
                            )}
                            <Button
                                variant="primary"
                                disabled={draftConflictCount > 0 && state.draftConflictPolicy === null}
                                onClick={() => void applyMerge()}
                            >
                                {messages.progressImport.merge}
                            </Button>
                            <Button variant="stop" onClick={requestReplaceConfirmation}>
                                {messages.progressImport.replaceAll}
                            </Button>
                        </>
                    )}
                </section>
            )}
        </div>
    );
}
