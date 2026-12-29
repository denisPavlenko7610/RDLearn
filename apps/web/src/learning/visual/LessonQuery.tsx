import {DataTable} from '../../components/data-table/DataTable';
import {messages} from '../../locales/index.ts';
import {InlineText} from '../lessons/LessonStepFrame';
import {StepControls} from './StepControls';
import type {QueryPicture} from './tables.ts';
import {useStepper} from './useStepper.ts';
import './tables.css';

/** A query step by step, in the order the database works and not in the order it is written. */
export function LessonQuery({picture}: {picture: QueryPicture}) {
    const text = messages.lesson.visual;
    const stepper = useStepper(picture.stages.length);
    const {line, columns, rows, note} = picture.stages[stepper.index];
    const tallest = Math.max(...picture.stages.map(stage => stage.rows.length));
    return (
        <section className="lesson-step visual table-visual" aria-label={text.query}>
            <p className="lesson-step-label">{text.query}</p>
            <ol className="table-visual-lines">
                {picture.lines.map((code, index) => (
                    <li key={index} aria-current={index === line ? 'step' : undefined}>
                        <code>{code}</code>
                    </li>
                ))}
            </ol>
            <p className="visual-note" aria-live={stepper.playing ? 'off' : 'polite'}>
                <InlineText>{note}</InlineText>
            </p>
            <StepControls stepper={stepper} />
            <div className="table-visual-stage" style={{'--rows': tallest} as React.CSSProperties}>
                <DataTable heads={columns} rows={rows} />
            </div>
        </section>
    );
}
