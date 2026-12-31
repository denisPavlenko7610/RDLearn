import {Suspense, use, useEffect, useState} from 'react';
import {loadContent} from '../../components/content-cache';
import {messages} from '../../locales/index.ts';
import type {CourseManifest} from '../content/preview-content';
import {useJobDemand, type DemandSnapshot} from '../catalog/useJobDemand';

const number = new Intl.NumberFormat('ru-RU');
const date = new Intl.DateTimeFormat('ru-RU', {dateStyle: 'medium', timeZone: 'UTC'});
const text = messages.about.marketDemand;
const figureText = text.figures;

function MarketFigures({snapshot}: {snapshot: DemandSnapshot}) {
    const content = use(loadContent<CourseManifest>('/api/v1/courses'));
    if (content.status !== 'ready') return null;
    const sample = snapshot.competition;

    return (
        <>
            <p>
                {figureText.openVacanciesAt}{' '}
                <time dateTime={snapshot.date}>{date.format(new Date(snapshot.date))}</time>.
            </p>
            {sample && (
                <p>
                    {figureText.responsesFrom} <a href={sample.sourceUrl}>{sample.source}</a>.{' '}
                    {figureText.coverage(sample.coverage)}{' '}
                    {figureText.vacancyPeriod(date.format(new Date(sample.start)), date.format(new Date(sample.end)))}
                </p>
            )}
            <ul className="market-figures">
                {content.content.tracks
                    ?.filter(track => !track.start)
                    .map(({id, title}) => {
                        const row = snapshot.directions[id];
                        const cohort = sample?.directions[id];
                        return (
                            <li key={id}>
                                <strong>{title}</strong>
                                <span>
                                    {row ? (
                                        <a href={row.url}>{figureText.openVacancies(number.format(row.count))}</a>
                                    ) : (
                                        figureText.noOpenVacancies
                                    )}
                                </span>
                                {cohort && (
                                    <span>
                                        {figureText.applications(
                                            number.format(cohort.applications),
                                            number.format(cohort.vacancies),
                                        )}
                                    </span>
                                )}
                            </li>
                        );
                    })}
            </ul>
        </>
    );
}

export function MarketDemandInfo() {
    const snapshot = useJobDemand();
    const [showFigures, setShowFigures] = useState(false);
    useEffect(() => {
        if (window.location.hash === '#job-demand') document.getElementById('job-demand')?.scrollIntoView();
    }, []);
    return (
        <section id="job-demand" className="info-section">
            <h2>{text.title}</h2>
            <p>{text.scoringBasis}</p>
            <p>{text.scoringMethod}</p>
            <p>{text.sourceDetails}</p>
            {(!snapshot || !snapshot.competition) && <p>{text.noConfirmedApplications}</p>}
            {snapshot && (
                <details onToggle={event => setShowFigures(event.currentTarget.open)}>
                    <summary>{text.detailsTitle}</summary>
                    <Suspense fallback={null}>{showFigures && <MarketFigures snapshot={snapshot} />}</Suspense>
                </details>
            )}
        </section>
    );
}
