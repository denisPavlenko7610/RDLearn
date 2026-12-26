import {useState} from 'react';
import {Button} from '../../components/ui';
import {readStoryEnabled} from '../../learning/story/story-mode';
import {messages} from '../../locales/index.ts';

/** Offered under a solved exercise; going on keeps the usual next step. */
export function PauseOffer({next}: {next?: {href: string}}) {
    const [choice, setChoice] = useState<'asked' | 'on' | 'stop'>('asked');
    const [storyEnabled] = useState(readStoryEnabled);

    if (choice === 'on') return null;
    if (choice === 'stop') return <p role="status">{messages.practice.pause.stopped}</p>;
    return (
        <div className="pause-offer">
            <p>{storyEnabled ? messages.practice.pause.line : messages.practice.pause.plain}</p>
            <div className="pause-offer-actions">
                {next ? (
                    <a className="button-primary" href={next.href}>
                        {messages.practice.pause.goOn}
                    </a>
                ) : (
                    <Button variant="primary" onClick={() => setChoice('on')}>
                        {messages.practice.pause.goOn}
                    </Button>
                )}
                <Button onClick={() => setChoice('stop')}>{messages.practice.pause.stop}</Button>
            </div>
        </div>
    );
}
