import {useEffect, useState} from 'react';
import {useIdleMotion} from '../../appearance/use-motion';
import {getCompanionLine} from '../../learning/story/companion-lines';
import {saveTalkPositions, type CompanionTalk} from '../../learning/story/companion-talk';
import {messages} from '../../locales/index.ts';
import {CharacterArt} from './CharacterArt';
import './companion.css';

/** A character who keeps the learner company: tells stories, jokes and reacts to the code. */
export function Companion({talk, studying}: {talk: CompanionTalk; studying: boolean}) {
    // Only narrow screens fold the line, so that it does not take space from the lesson.
    const [expanded, setExpanded] = useState(false);
    const idleMotion = useIdleMotion();
    useEffect(() => saveTalkPositions(talk), [talk]);

    const {name, role} = messages.companions.crew[talk.speaker];
    const line = getCompanionLine(talk);
    const reactionKey = talk.reaction ? `${talk.reaction}-${talk.reactionCounts[talk.reaction] ?? 0}` : '';

    return (
        <aside
            className={'companion' + (expanded ? ' expanded' : '') + (studying ? '' : ' companion-quiet')}
            aria-label={messages.companions.label(name)}
            data-speaker={talk.speaker}
            data-motion={idleMotion ? 'on' : 'off'}
        >
            <div
                className="companion-art"
                data-mood={line.mood}
                data-reaction={talk.reaction}
                key={`${talk.speaker}-${line.mood}-${reactionKey}`}
            >
                <CharacterArt name={talk.speaker} mood={line.mood} />
            </div>
            <div className="companion-bubble">
                <p className="companion-name">
                    <strong>{name}</strong> <span>{role}</span>
                </p>
                <p className="companion-text" aria-live="polite">
                    {line.text}
                </p>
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
