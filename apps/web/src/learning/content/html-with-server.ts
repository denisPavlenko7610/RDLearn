import {common, type LanguageFn} from 'lowlight';

/** HTML where the line `<!-- server.js -->` starts the server of the page: the rest of the text is JavaScript. */
export const htmlWithServer: LanguageFn = hljs => {
    const html = common.xml(hljs);
    return {
        ...html,
        contains: [
            {
                scope: 'comment',
                begin: /<!-- server\.[jt]s/,
                end: /-->/,
                starts: {end: /(?!)/, subLanguage: 'javascript'},
            },
            ...html.contains,
        ],
    };
};
