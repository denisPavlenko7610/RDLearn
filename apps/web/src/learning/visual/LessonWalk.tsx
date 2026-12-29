import {messages} from '../../locales/index.ts';
import {InlineText} from '../lessons/LessonStepFrame';
import {StepControls} from './StepControls';
import {useStepper} from './useStepper.ts';
import type {CodeWalk} from './walk.ts';
import './tables.css';

/** A text part by part: a press on a line tells what it is for. */
export function LessonWalk({walk}: {walk: CodeWalk}) {
    const text = messages.lesson.visual;
    const {lines, parts} = walk;
    const stepper = useStepper(parts.length);
    const {note, lines: chosen} = parts[stepper.index];
    return (
        <section className="lesson-step visual table-visual" aria-label={text.walk}>
            <p className="lesson-step-label">{text.walk}</p>
            <ol className="table-visual-lines">
                {lines.map((code, place) => {
                    const part = parts.findIndex(item => item.lines.includes(place));
                    return (
                        <li key={place} aria-current={chosen.includes(place) ? 'step' : undefined}>
                            {part < 0 ? (
                                <code>{code || ' '}</code>
                            ) : (
                                <button type="button" onClick={() => stepper.go(part)}>
                                    <code>{code}</code>
                                </button>
                            )}
                        </li>
                    );
                })}
            </ol>
            <div className="walk-notes">
                {parts.map((item, index) => (
                    <p key={index} aria-hidden="true">
                        <InlineText>{item.note}</InlineText>
                    </p>
                ))}
                <p className="visual-note" aria-live={stepper.playing ? 'off' : 'polite'}>
                    <InlineText>{note}</InlineText>
                </p>
            </div>
            <StepControls stepper={stepper} />
        </section>
    );
}
