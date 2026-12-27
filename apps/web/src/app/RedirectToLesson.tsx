import {useEffect} from 'react';
import {LoadingState, Page} from '../components/Page';
import {messages} from '../locales/index.ts';

export function RedirectToLesson({href}: {href: string}) {
    useEffect(() => {
        // Old links to a lesson section must still open that section.
        window.location.replace(href + window.location.hash);
    }, [href]);

    return (
        <Page>
            <LoadingState label={messages.app.loadingMaterial} />
        </Page>
    );
}
