import {useEffect} from 'react';
import {LoadingState, Page} from '../components/Page';
import {messages} from '../locales/index.ts';

export function Redirect({href}: {href: string}) {
    useEffect(() => {
        // Old links to a section of the page must still open that section.
        // Deferred: on the first load the router starts listening after this effect.
        const timer = window.setTimeout(() => {
            window.history.replaceState(null, '', href + window.location.hash);
            window.dispatchEvent(new PopStateEvent('popstate'));
        });
        return () => window.clearTimeout(timer);
    }, [href]);

    return (
        <Page loading>
            <LoadingState label={messages.app.loadingMaterial} />
        </Page>
    );
}
