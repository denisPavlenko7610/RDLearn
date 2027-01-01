import {useState, type ReactNode} from 'react';
import type {LivePageKind} from '../../../../../../packages/live-page/kinds.ts';
import {Button} from '../../../components/ui';
import {messages} from '../../../locales/index.ts';
import {ExampleCodeActions} from '../ExampleCodeActions';
import {LivePage} from '../../../practice/live-page/LivePage';
import './page-example.css';

/** An example whose component or script works right under the code. */
export function LiveExample({source, kind, children}: {source: string; kind: LivePageKind; children: ReactNode}) {
    const text = messages.lesson.page;
    const [draft, setDraft] = useState<string>();
    const [shown, setShown] = useState(source);

    return (
        <div className="lesson-example page-example">
            <p className="lesson-example-title">{text.liveTitle}</p>
            {draft === undefined ? (
                <pre>{children}</pre>
            ) : (
                <textarea
                    className="lesson-example-editor"
                    aria-label={messages.lesson.exampleCode}
                    rows={draft.split('\n').length + 1}
                    value={draft}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                    autoFocus
                    onChange={(event) => setDraft(event.currentTarget.value)}
                />
            )}
            <LivePage source={shown} kind={kind} title={text.frame} />
            <div className="lesson-example-actions">
                <ExampleCodeActions source={draft ?? shown}/>
                {draft === undefined ? (
                    <Button onClick={() => setDraft(source)}>{messages.lesson.editExample}</Button>
                ) : (
                    <>
                        <Button variant="primary" onClick={() => setShown(draft)} disabled={draft === shown}>
                            <span aria-hidden="true">▶</span> {text.show}
                        </Button>
                        <Button
                            onClick={() => {
                                setDraft(undefined);
                                setShown(source);
                            }}
                        >
                            {messages.lesson.restoreExample}
                        </Button>
                    </>
                )}
            </div>
        </div>
    );
}
