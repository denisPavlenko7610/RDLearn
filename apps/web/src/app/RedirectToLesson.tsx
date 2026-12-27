import {useEffect} from 'react';
import {LoadingState, Page} from '../components/Page';
import {messages} from '../locales/index.ts';

export function RedirectToLesson({href}: {href: string}) {
    useEffect(() => {
        window.location.replace(href);
    }, [href]);

    return (
        <Page>
            <LoadingState label={messages.app.loadingMaterial} />
        </Page>
    );
}
