import {Suspense, use, useEffect, useState} from 'react';
import {loadContent} from '../../components/content-cache';
import {messages} from '../../locales/index.ts';
import type {CourseManifest} from '../content/preview-content';
import {useJobDemand, type DemandSnapshot, type JobFilter} from '../catalog/useJobDemand';

const number = new Intl.NumberFormat('ru-RU');
const date = new Intl.DateTimeFormat('ru-RU', {dateStyle: 'medium', timeZone: 'UTC'});
const text = messages.about.marketDemand;
const figureText = text.figures;

function filterDescription(filter: JobFilter) {
    const labels = figureText.filter;
    return (Object.keys(labels) as (keyof typeof labels)[])
        .filter(key => filter[key])
        .map(key => labels[key] + ' · ' + filter[key])
        .join(' / ');
}

function MarketFigures({snapshot}: {snapshot: DemandSnapshot}) {
    const content = use(loadContent<CourseManifest>('/api/v1/courses'));
    if (content.status !== 'ready') return null;
    return (
        <>
            <p>
                {figureText.openVacanciesAt}{' '}
                <time dateTime={snapshot.date}>{date.format(new Date(snapshot.date))}</time>.
            </p>
            <ul className="market-figures">
                {content.content.tracks
                    ?.filter(track => !track.start)
                    .map(({id, title}) => {
                        const row = snapshot.directions[id];
                        const searches = snapshot.filters?.[id] ?? [];
                        return (
                            <li key={id}>
                                <strong>{title}</strong>
                                <ul className="market-figure-searches">
                                    {searches.map((filter, index) => {
                                        const result = row?.searches[index];
                                        return (
                                            <li key={index}>
                                                <small>{filterDescription(filter)}</small>
                                                <span>
                                                    {result?.count != null && result.url ? (
                                                        <a href={result.url}>
                                                            {figureText.openVacancies(number.format(result.count))}
                                                            {result.date && result.date !== snapshot.date && (
                                                                <time dateTime={result.date}> · {date.format(new Date(result.date))}</time>
                                                            )}
                                                        </a>
                                                    ) : (
                                                        figureText.noOpenVacancies
                                                    )}
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>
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
            {snapshot && (
                <details onToggle={event => setShowFigures(event.currentTarget.open)}>
                    <summary>{text.detailsTitle}</summary>
                    <Suspense fallback={null}>{showFigures && <MarketFigures snapshot={snapshot} />}</Suspense>
                </details>
            )}
        </section>
    );
}
