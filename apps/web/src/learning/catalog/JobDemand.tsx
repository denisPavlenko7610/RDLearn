import {messages} from '../../locales/index.ts';
import type {MarketMetric} from './demand-scores';

const number = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 1});
const date = new Intl.DateTimeFormat('ru-RU', {timeZone: 'UTC'});
const starPath = 'M13 2 15 9 23 9 16 14 17 22 11 17 3 22 7 14 2 9 9 9Z';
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
                                fill={i >= stars ? 'none' : i + 1 <= stars ? 'currentColor' : 'transparent'}
                            >
                                <path d={starPath} />
                                {stars === i + 0.5 && (
                                    <path d={starPath} fill="currentColor" clipPath="inset(0 50% 0 0)" />
                                )}
                            </svg>
                        ))}
                    </span>
                </span>
            </a>
            <a className="market-source" href={metric.url}>
                <span className="market-scale">
                    <span>
                        {text.vacancies}
                        {metric.technology && ` · ${text.technologyVacancies(metric.technology)}`}
                        {metric.filter?.role && ` · ${text.byRole(metric.filter.role)}`}
                        {metric.filter?.query && ` · ${text.byQuery(metric.filter.query)}`}
                    </span>
                    <strong>≈ {number.format(count)}</strong>
                </span>
                {metric.date && <time dateTime={metric.date}>{date.format(new Date(metric.date))}</time>}
            </a>
            {metric.frameworks.length > 0 && (
                <div className="market-frameworks">
                    <span>{metric.showFrameworks ? text.frameworks : text.examples}</span>
                    {metric.frameworks.map(item => (
                        <a key={item.query
                                        ? text.byQuery(item.query)
                                        : item.role
                                          ? text.byRole(item.role)
                                          : item.name} href={item.url}>
                            <span className="market-scale">
                                <span>
                                    {item.name}
                                    {item.date && (
                                        <time dateTime={item.date}> · {date.format(new Date(item.date))}</time>
                                    )}
                                </span>
                                <strong>≈ {number.format(item.count)}</strong>
                            </span>
                        </a>
                    ))}
                </div>
            )}
        </div>
    );
}
