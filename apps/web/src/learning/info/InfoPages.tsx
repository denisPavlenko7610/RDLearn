import notice from '../../../../../NOTICE?raw';
import type {ReactNode} from 'react';
import {issuesUrl, supportUrl} from '../../app/site-links.ts';
import {analyticsConfig, trackEvent} from '../../infrastructure/analytics/analytics';
import {InfoSections, type InfoSection} from '../../components/InfoSections.ts';
import {WhatsNewList} from '../../components/WhatsNewList.ts';
import {whatsNewItems} from '../../locales/ru-whats-new.ts';
import {Page, PageHeader} from '../../components/Page';
import {visitsCounted} from '../../infrastructure/analytics/visits';
import {CloudUsageInfo} from './CloudUsageInfo';
import {MarketDemandInfo} from './MarketDemandInfo';
import {messages} from '../../locales/index.ts';
import './info-pages.css';

interface InfoPageProps {
    title: string;
    description: string;
    sections: readonly InfoSection[];
    /** Shown right under the description, above the sections. */
    lead?: ReactNode;
    children?: ReactNode;
}

function InfoPage({title, description, sections, lead, children}: InfoPageProps) {
    return (
        <Page crumbs={[{label: title}]} className="info-page">
            <PageHeader title={title} description={description} />
            {lead}
            <InfoSections sections={sections} />
            {children}
        </Page>
    );
}

export function AboutPage() {
    return (
        <InfoPage {...messages.about}>
            <MarketDemandInfo />
        </InfoPage>
    );
}

export function PrivacyPage() {
    const {sections, counter, visits, counterPolicy, hostingPolicies, support} = messages.privacy;
    const replacement = analyticsConfig ? counter : visitsCounted ? visits : undefined;
    const shown = sections.map(section => (section.title === replacement?.title ? replacement : section));
    return (
        <InfoPage
            {...messages.privacy}
            sections={supportUrl ? [...shown, support] : shown}
        >
            <ul>
                {(analyticsConfig ? [...hostingPolicies, counterPolicy] : hostingPolicies).map(({label, href}) => (
                    <li key={href}>
                        <a href={href} rel="noreferrer">
                            {label}
                        </a>
                    </li>
                ))}
            </ul>
        </InfoPage>
    );
}

export function SupportPage() {
    return (
        <InfoPage
            {...messages.support}
            lead={
                <p>
                    <a href={supportUrl} rel="noreferrer" onClick={() => trackEvent({name: 'support_click'})}>
                        {messages.support.link}
                    </a>
                </p>
            }
        >
            <p>
                <a href={issuesUrl} rel="noreferrer">
                    {messages.support.report}
                </a>
            </p>
            {visitsCounted && <CloudUsageInfo />}
        </InfoPage>
    );
}

export function WhatsNewPage() {
    const {title, description} = messages.whatsNew;
    return (
        <Page crumbs={[{label: title}]} className="info-page">
            <PageHeader title={title} description={description} />
            <WhatsNewList items={whatsNewItems} />
        </Page>
    );
}

export function LicensesPage() {
    return (
        <InfoPage {...messages.licenses}>
            <section className="info-section">
                <h2>{messages.licenses.thirdParty}</h2>
                <p>
                    <a href="/third-party-licenses.txt" target="_blank" rel="noopener">
                        {messages.licenses.fullTexts}
                    </a>
                </p>
                <pre className="info-notice" lang="en">
                    {notice}
                </pre>
            </section>
        </InfoPage>
    );
}
