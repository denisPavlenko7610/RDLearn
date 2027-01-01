import {useState} from 'react';
import type {RunnerLanguage} from '../../../../../packages/runner-protocol/languages.ts';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import {playgroundExamplePath, savePlaygroundExample} from './playground-example';

export function ExampleCodeActions({
    source,
    playgroundLanguage,
}: {
    source: string;
    playgroundLanguage?: RunnerLanguage;
}) {
    const [status, setStatus] = useState('');

    async function copy() {
        try {
            await navigator.clipboard.writeText(source);
            setStatus(messages.lesson.projectFile.copied);
        } catch {
            setStatus(messages.lesson.copyExampleError);
        }
    }

    function openInPlayground() {
        if (!playgroundLanguage) return;
        const id = savePlaygroundExample(source, playgroundLanguage);
        if (!id) {
            setStatus(messages.lesson.openExampleError);
            return;
        }
        window.location.assign(playgroundExamplePath(id));
    }

    return (
        <>
            <Button onClick={copy}>{messages.lesson.projectFile.copy}</Button>
            {playgroundLanguage === 'csharp' && (
                <Button onClick={openInPlayground}>{messages.lesson.openExampleInPlayground}</Button>
            )}
            {status && <span role="status">{status}</span>}
        </>
    );
}