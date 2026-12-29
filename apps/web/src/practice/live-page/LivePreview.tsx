import {useState} from 'react';
import type {LivePageKind} from '../../../../../packages/live-page/kinds.ts';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import {LivePage} from './LivePage';

/** Starts with the author's code, never with the draft: an endless loop in it would stop the page on every visit. */
export function LivePreview({
    source,
    initialSource,
    kind,
}: {
    source: string;
    initialSource: string;
    kind: LivePageKind;
}) {
    const text = messages.practice.livePage;
    const [shown, setShown] = useState(initialSource);
    return (
        <>
            <LivePage source={shown} kind={kind} title={messages.practice.webPage.page} />
            <div className="live-page-actions">
                <Button onClick={() => setShown(source)} disabled={source === shown}>
                    <span aria-hidden="true">▶</span> {text.show}
                </Button>
                {source !== shown && <span className="live-page-note">{text.changed}</span>}
            </div>
        </>
    );
}
