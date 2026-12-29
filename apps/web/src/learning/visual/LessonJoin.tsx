import {useId, useState} from 'react';
import {DataTable} from '../../components/data-table/DataTable';
import {messages} from '../../locales/index.ts';
import {InlineText} from '../lessons/LessonStepFrame';
import {joinKinds, joinTables, type JoinKind, type JoinPicture} from './tables.ts';
import './tables.css';

/** Two tables and their join: the learner switches the kind and sees which rows stay. */
export function LessonJoin({picture}: {picture: JoinPicture}) {
    const text = messages.lesson.visual;
    const name = useId();
    const [kind, setKind] = useState<JoinKind>('JOIN');
    const {left, right, leftKey, rightKey, caption} = picture;
    const {leftRows, rightRows, answer} = joinTables(picture, kind);
    return (
        <section className="lesson-step visual table-visual" aria-label={text.join}>
            <p className="lesson-step-label">{text.join}</p>
            <fieldset className="table-visual-choice">
                <legend className="visually-hidden">{text.joinKind}</legend>
                {joinKinds.map(item => (
                    <label key={item}>
                        <input type="radio" name={name} checked={item === kind} onChange={() => setKind(item)} />
                        <span>{item}</span>
                    </label>
                ))}
            </fieldset>
            <div className="table-visual-pair">
                <DataTable title={left.name} heads={left.columns} rows={leftRows} />
                <DataTable title={right.name} heads={right.columns} rows={rightRows} />
            </div>
            <p className="table-visual-query">
                <code>
                    FROM {left.name} <b>{kind}</b> {right.name} ON {left.name}.{leftKey} = {right.name}.{rightKey}
                </code>
            </p>
            <div aria-live="polite">
                <DataTable
                    title={text.answer(answer.length)}
                    heads={[...left.columns, ...right.columns]}
                    rows={answer}
                />
            </div>
            <p className="visual-note">
                <InlineText>{caption}</InlineText>
            </p>
        </section>
    );
}
