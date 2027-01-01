import {createElement} from 'react';
import type {WhatsNewItem} from '../locales/ru-whats-new.ts';

const dateFormat = new Intl.DateTimeFormat('ru-RU', {timeZone: 'UTC'});

export function WhatsNewList({items}: {items: readonly WhatsNewItem[]}) {
    return createElement(
        'ol',
        {className: 'whats-new-list'},
        items.map(({date, text}) =>
            createElement(
                'li',
                {key: `${date}-${text}`, className: 'card whats-new-item'},
                createElement('time', {dateTime: date}, dateFormat.format(new Date(`${date}T00:00:00Z`))),
                createElement('p', null, text),
            ),
        ),
    );
}
