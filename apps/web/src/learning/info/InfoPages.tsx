import notice from '../../../../../NOTICE?raw';
import type {ReactNode} from 'react';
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
    const {sections, counter, counterPolicy, hostingPolicies} = messages.privacy;
    return (
        <InfoPage
            {...messages.privacy}
            sections={
                analyticsConfig
                    ? sections.map(section => (section.title === counter.title ? counter : section))
                    : sections
            }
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

export function LicensesPage() {
    return (
        <InfoPage {...messages.licenses}>
            <section className="info-section">
                <h2>{messages.licenses.thirdParty}</h2>
                <pre className="info-notice" lang="en">
                    {notice}
                </pre>
            </section>
        </InfoPage>
    );
}
