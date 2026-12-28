import {useEffect, useState} from 'react';
import {supportUrl} from '../../app/site-links.ts';
import {Button} from '../../components/ui';
import {isSignInOfferVisible} from '../../infrastructure/cloud/cloud-prompt';
import {messages} from '../../locales/index.ts';
import {markSupportOfferShown, shouldShowSupportOffer, snoozeSupportOffer} from '../support-offer';

export function SupportOffer({moduleId}: {moduleId: string}) {
    const [visible, setVisible] = useState(() =>
        shouldShowSupportOffer(moduleId, {url: supportUrl, signInOffered: isSignInOfferVisible()}),
    );

    useEffect(() => {
        if (visible) markSupportOfferShown(moduleId);
    }, [moduleId, visible]);

    if (!visible) return null;
    const text = messages.practice.supportOffer;

    return (
        <p className="support-offer">
            {text.text}{' '}
            <a href="/support" onClick={() => snoozeSupportOffer()}>
                {text.link}
            </a>
            <Button
                onClick={() => {
                    snoozeSupportOffer();
                    setVisible(false);
                    // The pressed button disappears; keep the focus in the result panel.
                    document.getElementById('practice-output')?.focus({preventScroll: true});
                }}
            >
                {text.notNow}
            </Button>
        </p>
    );
}
