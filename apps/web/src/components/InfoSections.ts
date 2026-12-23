import {createElement, Fragment} from 'react';

export interface InfoSection {
    title: string;
    paragraphs: readonly string[];
}

export function InfoSections({sections}: {sections: readonly InfoSection[]}) {
    return createElement(
        Fragment,
        null,
        sections.map(({title, paragraphs}) =>
            createElement(
                'section',
                {key: title, className: 'info-section'},
                createElement('h2', null, title),
                paragraphs.map(text => createElement('p', {key: text}, text)),
            ),
        ),
    );
}
