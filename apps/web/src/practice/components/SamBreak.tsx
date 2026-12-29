import {useId, useRef, useState} from 'react';
import {CharacterArt} from '../../components/companions/CharacterArt';
import {messages} from '../../locales/index.ts';
import './sam-break.css';

type Tray = 'order' | 'reserve';

export function SamBreak({moduleId}: { moduleId: string }) {
    const id = useId();
    const heading = useRef<HTMLHeadingElement>(null);
    const [phase, setPhase] = useState<'offer' | 'playing' | 'finished' | 'skipped'>('offer');
    const [choices, setChoices] = useState<Partial<Record<number, Tray>>>({});
    const [mistakes, setMistakes] = useState<number>();
    const text = messages.samBreak;
    const round = text.rounds[moduleId];
    if (!round) return null;

    function moveTo(next: typeof phase) {
        setPhase(next);
        heading.current?.focus();
    }

    return (
        <section className="sam-break" aria-labelledby={id}>
            <h4 id={id} ref={heading} tabIndex={-1}>{text.title}</h4>
            {phase === 'offer' && (
                <>
                    <p>{text.offer}</p>
                    <div className="sam-break-actions">
                        <button className="button-secondary" type="button" onClick={() => moveTo('playing')}>
                            {text.start}
                        </button>
                        <button className="button-secondary" type="button" onClick={() => moveTo('skipped')}>
                            {text.skip}
                        </button>
                    </div>
                </>
            )}
            {phase === 'playing' && (
                <>
                    <div className="sam-break-rule">
                        <CharacterArt name="sam" mood="happy"/>
                        <p>{round.rule}</p>
                    </div>
                    <div className="sam-break-cups">
                        {round.cups.map(([label], index) => (
                            <fieldset key={label}>
                                <legend>{label}</legend>
                                {([
                                    ['order', text.toOrder],
                                    ['reserve', text.toReserve],
                                ] as const).map(([tray, trayName]) => (
                                    <label key={tray}>
                                        <input type="radio" name={id + index} checked={choices[index] === tray}
                                               onChange={() => {
                                                   setChoices(previous => ({...previous, [index]: tray}));
                                                   setMistakes(undefined);
                                               }}/>
                                        {trayName}
                                    </label>
                                ))}
                            </fieldset>
                        ))}
                    </div>
                    <p role="status">
                        {mistakes !== undefined && text.mistakes(mistakes)}
                    </p>
                    <div className="sam-break-actions">
                        <button className="button-secondary" type="button"
                                disabled={Object.keys(choices).length < round.cups.length}
                                onClick={() => {
                                    const count = round.cups.filter(([, tray], index) => choices[index] !== tray).length;
                                    if (count === 0) moveTo('finished');
                                    else setMistakes(count);
                                }}>
                            {text.check}
                        </button>
                        <button className="button-secondary" type="button" onClick={() => moveTo('skipped')}>
                            {text.skip}
                        </button>
                    </div>
                </>
            )}
            {phase === 'finished' && <p role="status">{text.finished}</p>}
            {phase === 'skipped' && <p role="status">{text.skipped}</p>}
        </section>
    );
}