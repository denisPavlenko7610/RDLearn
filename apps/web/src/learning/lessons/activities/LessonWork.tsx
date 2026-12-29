import {ByteDragon} from '../../../components/companions/ByteDragon';
import {messages} from '../../../locales/index.ts';
import {SafeMarkdown} from '../../content/SafeMarkdown';
import {InlineText} from '../LessonStepFrame';
import type {WorkNote} from './work.ts';
import './lesson-work.css';

function TradeOffs({className, label, items}: {className: string; label: string; items: string[]}) {
    if (items.length === 0) return null;
    return (
        <div className={className}>
            <p>{label}</p>
            <ul>
                {items.map(item => (
                    <li key={item}>
                        <InlineText>{item}</InlineText>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/** An aside about the topic in real projects. Byte only decorates it, the text is not his line. */
export function LessonWork({note}: {note: WorkNote}) {
    const text = messages.lesson.work;
    return (
        <aside className="lesson-work" aria-label={text.label}>
            <div className="lesson-work-byte">
                <ByteDragon pose="hint" />
            </div>
            <div className="lesson-work-body">
                <p className="lesson-work-label">{text.label}</p>
                <p className="lesson-work-title">
                    <InlineText>{note.title}</InlineText>
                </p>
                {note.text.map(paragraph => (
                    <p key={paragraph}>
                        <InlineText>{paragraph}</InlineText>
                    </p>
                ))}
                {note.code && (
                    <SafeMarkdown>{'```' + note.code.language + '\n' + note.code.source + '\n```'}</SafeMarkdown>
                )}
                {(note.pros.length > 0 || note.cons.length > 0) && (
                    <div className="lesson-work-choice">
                        <TradeOffs className="lesson-work-pros" label={text.pros} items={note.pros} />
                        <TradeOffs className="lesson-work-cons" label={text.cons} items={note.cons} />
                    </div>
                )}
            </div>
        </aside>
    );
}
