import {useState} from 'react';
import {messages} from '../../locales/index.ts';
import {InlineText} from '../lessons/LessonStepFrame';
import type {PromptPicture} from './prompt.ts';
import './prompt.css';

/** A request put together from parts: every part changes what the assistant sends back. */
export function LessonPrompt({picture}: {picture: PromptPicture}) {
    const text = messages.lesson.visual;
    const {task, parts, caption} = picture;
    const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
    const toggle = (name: string) =>
        setChosen(before =>
            before.has(name) ? new Set([...before].filter(item => item !== name)) : new Set([...before, name]),
        );
    return (
        <section className="lesson-step visual prompt-visual" aria-label={text.prompt}>
            <p className="lesson-step-label">{text.prompt}</p>
            <div className="prompt-parts">
                {parts.map(({name}) => (
                    <label key={name}>
                        <input type="checkbox" checked={chosen.has(name)} onChange={() => toggle(name)} />
                        {name}
                    </label>
                ))}
            </div>
            <div className="prompt-sides">
                <div>
                    <p className="prompt-side-name">{text.promptAsk}</p>
                    <p>{task}</p>
                    {parts
                        .filter(({name}) => chosen.has(name))
                        .map(part => (
                            <p key={part.name} className="prompt-added">
                                {part.text}
                            </p>
                        ))}
                </div>
                <div aria-live="polite">
                    <p className="prompt-side-name">{text.promptAnswer}</p>
                    <ul>
                        {parts.map(part => (
                            <li key={part.name} data-right={chosen.has(part.name) || undefined}>
                                <InlineText>{chosen.has(part.name) ? part.with : part.without}</InlineText>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <p className="visual-note" hidden={chosen.size < parts.length}>
                <InlineText>{caption}</InlineText>
            </p>
        </section>
    );
}
