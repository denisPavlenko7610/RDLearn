import notice from '../../../../../NOTICE?raw';
import type {ReactNode} from 'react';
import {supportUrl} from '../../app/site-links.ts';
import {analyticsConfig} from '../../infrastructure/analytics/analytics';
import {InfoSections, type InfoSection} from '../../components/InfoSections.ts';
import {Page, PageHeader} from '../../components/Page';
import {messages} from '../../locales/index.ts';
import './info-pages.css';

interface InfoPageProps {
    title: string;
    description: string;
    sections: readonly InfoSection[];
    children?: ReactNode;
}

function InfoPage({title, description, sections, children}: InfoPageProps) {
    return (
        <Page crumbs={[{label: title}]} className="info-page">
            <PageHeader title={title} description={description} />
            <InfoSections sections={sections} />
            {children}
        </Page>
    );
}

export function AboutPage() {
    return <InfoPage {...messages.about} />;
}

export function PrivacyPage() {
    const {sections, counter, counterPolicy, hostingPolicies, support} = messages.privacy;
    const shown = analyticsConfig
        ? sections.map(section => (section.title === counter.title ? counter : section))
        : sections;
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
        <InfoPage {...messages.support}>
            <p>
                <a href={supportUrl} rel="noreferrer">
                    {messages.support.link}
                </a>
            </p>
        </InfoPage>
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
