import {useId, useMemo, useState} from 'react';
import {Button} from '../../../components/ui';
import {messages} from '../../../locales/index.ts';
import {ExampleCodeActions} from '../ExampleCodeActions';
import {PageFrame} from '../../../practice/web-page/PageFrame';
import {SafeMarkdown} from '../../content/SafeMarkdown';
import {applyPageChoices, readPageChoices} from './page-choices.ts';
import '../../journey/technology-picker.css';
import './lesson-compare.css';
import './page-example.css';

const narrowest = 280;
const widest = 640;

/** An HTML example with its page under the code: it follows every change at once. */
export function PageExample({source, resizable}: {source: string; resizable: boolean}) {
    const text = messages.lesson.page;
    const id = useId();
    const choices = useMemo(() => readPageChoices(source), [source]);
    const [picked, setPicked] = useState(() => choices.map(choice => choice.options[0]));
    const [draft, setDraft] = useState<string>();
    const [width, setWidth] = useState(widest);
    const code = draft ?? applyPageChoices(source, picked);

    return (
        <div className="lesson-example page-example">
            <p className="lesson-example-title">{text.title}</p>
            {draft === undefined ? (
                <SafeMarkdown>{'```html\n' + code + '\n```'}</SafeMarkdown>
            ) : (
                <textarea
                    className="lesson-example-editor"
                    aria-label={messages.lesson.exampleCode}
                    rows={code.split('\n').length + 1}
                    value={code}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                    autoFocus
                    onChange={event => setDraft(event.currentTarget.value)}
                />
            )}
            {draft === undefined &&
                choices.map((choice, index) => (
                    <fieldset className="lesson-compare-choice page-example-choice" key={index}>
                        <legend>{choice.label}</legend>
                        {choice.options.map(option => (
                            <label key={option}>
                                <input
                                    type="radio"
                                    name={`${id}-${index}`}
                                    checked={picked[index] === option}
                                    onChange={() => setPicked(picked.map((old, at) => (at === index ? option : old)))}
                                />
                                {option}
                            </label>
                        ))}
                    </fieldset>
                ))}
            {resizable && (
                <label className="page-example-width">
                    {text.width(width === widest ? undefined : width)}
                    <input
                        type="range"
                        min={narrowest}
                        max={widest}
                        step={10}
                        value={width}
                        onChange={event => setWidth(Number(event.currentTarget.value))}
                    />
                </label>
            )}
            <PageFrame source={code} title={text.frame} width={width === widest ? undefined : width} />
            <div className="lesson-example-actions">
                <ExampleCodeActions source={code}/>
                {draft === undefined ? (
                    <Button onClick={() => setDraft(code)}>{messages.lesson.editExample}</Button>
                ) : (
                    <Button onClick={() => setDraft(undefined)}>{messages.lesson.restoreExample}</Button>
                )}
            </div>
        </div>
    );
}
