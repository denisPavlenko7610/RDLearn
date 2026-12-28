import {useId, useRef, useState} from 'react';
import {CharacterArt} from '../../components/companions/CharacterArt';
import './sam-break.css';

type Tray = 'order' | 'reserve';
type Cup = readonly [label: string, tray: Tray];

const rounds: Readonly<Partial<Record<string, { rule: string; cups: readonly Cup[] }>>> = {
    awakening: {
        rule: 'Сэм: «Сегодня на поднос заказа идут чашки, у которых объём записан целым числом (int).»',
        cups: [['180', 'order'], ['120.5', 'reserve'], ['250', 'order'], ['90.5', 'reserve']],
    },
    control: {
        rule: 'Сэм: «В этот заказ идут чашки от 150 до 250 мл включительно. Представь условие volume >= 150 && volume <= 250.»',
        cups: [['150 мл', 'order'], ['260 мл', 'reserve'], ['140 мл', 'reserve'], ['250 мл', 'order']],
    },
    data: {
        rule: 'Сэм: «В словаре заказов есть ключи A2 и B4. Клади чашку в заказ, если словарь содержит её ключ.»',
        cups: [['B4', 'order'], ['B2', 'reserve'], ['A4', 'reserve'], ['A2', 'order']],
    },
    objects: {
        rule: 'Сэм: «Курьер забирает только чашки, чей класс реализует интерфейс ISealable. На этикетке записаны интерфейсы класса.»',
        cups: [
            ['A · IReusable', 'reserve'],
            ['B · ISealable', 'order'],
            ['C · IReusable, ISealable', 'order'],
            ['D · IInsulated', 'reserve'],
        ],
    },
    recovery: {
        rule: 'Сэм: «Пусть LINQ выберет чашки для заказа. Фильтр такой: cups.Where(cup => cup.Volume >= 200).»',
        cups: [['190 мл', 'reserve'], ['200 мл', 'order'], ['300 мл', 'order'], ['120 мл', 'reserve']],
    },
};

export function SamBreak({moduleId}: { moduleId: string }) {
    const id = useId();
    const heading = useRef<HTMLHeadingElement>(null);
    const [phase, setPhase] = useState<'offer' | 'playing' | 'finished' | 'skipped'>('offer');
    const [choices, setChoices] = useState<Partial<Record<number, Tray>>>({});
    const [mistakes, setMistakes] = useState<number>();
    const round = rounds[moduleId];
    if (!round) return null;

    function moveTo(next: typeof phase) {
        setPhase(next);
        heading.current?.focus();
    }

    return (
        <section className="sam-break" aria-labelledby={id}>
            <h4 id={id} ref={heading} tabIndex={-1}>Перерыв у Сэма</h4>
            {phase === 'offer' && (
                <>
                    <p>Сэм предлагает собрать заказ и вспомнить тему модуля.</p>
                    <div className="sam-break-actions">
                        <button className="button-secondary" type="button" onClick={() => moveTo('playing')}>
                            Собрать заказ
                        </button>
                        <button className="button-secondary" type="button" onClick={() => moveTo('skipped')}>
                            Пропустить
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
                                    ['order', 'В заказ'],
                                    ['reserve', 'В запас'],
                                ] as const).map(([tray, text]) => (
                                    <label key={tray}>
                                        <input type="radio" name={id + index} checked={choices[index] === tray}
                                               onChange={() => {
                                                   setChoices(previous => ({...previous, [index]: tray}));
                                                   setMistakes(undefined);
                                               }}/>
                                        {text}
                                    </label>
                                ))}
                            </fieldset>
                        ))}
                    </div>
                    <p role="status">
                        {mistakes !== undefined && `Чашек на другом подносе: ${mistakes}. Сверься с правилом.`}
                    </p>
                    <div className="sam-break-actions">
                        <button className="button-secondary" type="button"
                                disabled={Object.keys(choices).length < round.cups.length}
                                onClick={() => {
                                    const count = round.cups.filter(([, tray], index) => choices[index] !== tray).length;
                                    if (count === 0) moveTo('finished');
                                    else setMistakes(count);
                                }}>
                            Проверить заказ
                        </button>
                        <button className="button-secondary" type="button" onClick={() => moveTo('skipped')}>
                            Пропустить
                        </button>
                    </div>
                </>
            )}
            {phase === 'finished' && <p role="status">Заказ собран. Сэм забирает поднос.</p>}
            {phase === 'skipped' && <p role="status">Перерыв пропущен.</p>}
        </section>
    );
}