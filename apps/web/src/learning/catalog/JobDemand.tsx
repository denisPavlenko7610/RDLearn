import {messages} from '../../locales/index.ts';
import type {MarketMetric} from './demand-scores';

const number = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 1});
const date = new Intl.DateTimeFormat('ru-RU', {timeZone: 'UTC'});
const text = messages.courseCatalog.direction.demand;

export function JobDemand({metric}: {metric?: MarketMetric}) {
    if (!metric) {
        return (
            <div className="direction-demand">
                <a href="/about#job-demand">{text.unavailable}</a>
            </div>
        );
    }
    const {count, stars} = metric;
    return (
        <div className="direction-demand">
            <a href="/about#job-demand">
                <span className="market-scale">
                    <strong>{text.title}</strong>
                    <span className="market-stars" role="img" aria-label={text.rank(stars, 6)}>
                        {Array.from({length: 6}, (_, i) => (
                            <svg
                                key={i}
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                                fill={i < stars ? 'currentColor' : 'none'}
                            >
                                <path d="M13 2 15 9 23 9 16 14 17 22 11 17 3 22 7 14 2 9 9 9Z" />
                            </svg>
                        ))}
                    </span>
                </span>
                <span className="market-scale">
                    {metric.technology ? text.technologyVacancies(metric.technology) : text.vacancies}
                    <strong>{number.format(count)}</strong>
                </span>
            </a>
            <a href={metric.url}>Alion · {metric.date && date.format(new Date(metric.date))}</a>
        </div>
    );
}
