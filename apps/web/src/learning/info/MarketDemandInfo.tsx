import {Suspense, use, useEffect, useState} from 'react';
import {loadContent} from '../../components/content-cache';
import {messages} from '../../locales/index.ts';
import type {CourseManifest} from '../content/preview-content';
import {useJobDemand, type DemandSnapshot} from '../catalog/useJobDemand';

const number = new Intl.NumberFormat('ru-RU');
const date = new Intl.DateTimeFormat('ru-RU', {dateStyle: 'medium', timeZone: 'UTC'});
const text = messages.about.marketDemand;
const figureText = text.figures;

function filterDescription(snapshot: DemandSnapshot, id: string) {
    const filter = snapshot.filters?.[id];
    if (!filter) return null;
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
                        return (
                            <li key={id}>
                                <strong>{title}</strong>
                                <small>{filterDescription(snapshot, id)}</small>
                                <span>
                                    {row ? (
                                        <a href={row.url}>{figureText.openVacancies(number.format(row.count))}</a>
                                    ) : (
                                        figureText.noOpenVacancies
                                    )}
                                </span>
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
