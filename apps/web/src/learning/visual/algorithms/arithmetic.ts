import {Trace, type Algorithm, type Field, type Row, type Tone} from '../frames.ts';

const energy: Field = {name: 'size', label: 'Запас энергии (n)', kind: 'number', min: 0, max: 10};

const division: Algorithm = {
    title: 'Целое и дробное деление',
    code: `
int wholePerCompartment = n / 2; //@integer
double fractionalPerCompartment = n / 2.0; //@fractional
Console.WriteLine(wholePerCompartment); //@result
Console.WriteLine(fractionalPerCompartment);`,
    fields: [energy],
    run({size: n}) {
        const wholePerCompartment = Math.trunc(n / 2);
        const fractionalPerCompartment = n / 2;
        const integerRemainder = n % 2;
        const compartments = (wholeTone: Tone, fractionalTone: Tone): Row => ({
            kind: 'groups',
            title: 'Два отсека',
            groups: [
                {
                    label: 'n / 2',
                    tone: wholeTone,
                    items: [
                        {id: 'whole-a', text: `Отсек A: ${wholePerCompartment}`},
                        {id: 'whole-b', text: `Отсек B: ${wholePerCompartment}`},
                        {id: 'whole-remainder', text: `Остаток: ${integerRemainder}`},
                    ],
                },
                {
                    label: 'n / 2.0',
                    tone: fractionalTone,
                    items: [
                        {id: 'fractional-a', text: `Отсек A: ${fractionalPerCompartment}`},
                        {id: 'fractional-b', text: `Отсек B: ${fractionalPerCompartment}`},
                        {id: 'fractional-remainder', text: 'Остаток: 0'},
                    ],
                },
            ],
        });
        const values = {n, wholePerCompartment, fractionalPerCompartment, integerRemainder};
        const trace = new Trace();
        trace.add(
            'integer',
            `Целочисленное деление: в каждом отсеке по ${wholePerCompartment}. Остаток — ${integerRemainder}.`,
            [compartments('active', 'muted')],
            values,
        );
        trace.add(
            'fractional',
            `В n / 2.0 сохраняется половина: в каждом отсеке по ${fractionalPerCompartment}; остатка нет.`,
            [compartments('done', 'active')],
            values,
        );
        trace.add(
            'result',
            `Сравни: n / 2 даёт по ${wholePerCompartment}, n / 2.0 — по ${fractionalPerCompartment}. Остаток целого деления — ${integerRemainder}.`,
            [compartments('done', 'done')],
            values,
        );
        return trace.frames;
    },
};

export const arithmetic = {division};