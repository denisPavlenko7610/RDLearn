import {useEffect, useState} from 'react';
import {
    getCompanionLine,
    saveTalkPositions,
    type CompanionAction,
    type CompanionTalk,
} from '../learning/companion-talk';
import {messages} from '../locales/index.ts';
import {CharacterArt} from './CharacterArt';
import './companion.css';

/** A character who keeps the learner company: tells stories, jokes and reacts to the code. */
export function Companion({talk, onAction}: {talk: CompanionTalk; onAction: (action: CompanionAction) => void}) {
    // Only narrow screens fold the line, so that it does not take space from the lesson.
    const [expanded, setExpanded] = useState(false);
    useEffect(() => saveTalkPositions(talk), [talk]);

    const {name, role} = messages.companions.crew[talk.speaker];
    const line = getCompanionLine(talk);

    return (
        <aside
            className={'companion' + (expanded ? ' expanded' : '')}
            aria-label={messages.companions.label(name)}
            data-speaker={talk.speaker}
        >
            <div className="companion-art" key={talk.speaker + line.mood}>
                <CharacterArt name={talk.speaker} mood={line.mood} />
            </div>
            <div className="companion-bubble">
                <p className="companion-name">
                    <strong>{name}</strong> <span>{role}</span>
                </p>
                <p className="companion-text" aria-live="polite">
                    {line.text}
                </p>
                <div className="companion-actions">
                    <button type="button" onClick={() => onAction({type: 'next'})}>
                        {messages.companions.more}
                    </button>
                    <button type="button" onClick={() => onAction({type: 'another'})}>
                        {messages.companions.another}
                    </button>
                </div>
            </div>
            <button
                type="button"
                className="companion-toggle"
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
            >
                {expanded ? messages.companions.collapse : messages.companions.expand}
            </button>
        </aside>
    );
}
