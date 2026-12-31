import {messages} from '../../locales/index.ts';
import type {MarketMetric} from './demand-scores';

const number = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 1});
const date = new Intl.DateTimeFormat('ru-RU', {timeZone: 'UTC'});
const text = messages.courseCatalog.direction.demand;

function Scale({label, value, fraction}: {label: string; value: string; fraction?: number}) {
    return (
        <span className="market-scale">
            <span>{label}</span>
            <strong>{value}</strong>
            {fraction !== undefined && (
                <span aria-hidden="true" className="market-track">
                    <span style={{width: fraction * 100 + '%'}} />
                </span>
            )}
        </span>
    );
}

export function JobDemand({metric}: {metric?: MarketMetric}) {
    if (!metric) return null;
    const {count, volume, rank, total, competition, ratio, days, cohort} = metric;
    return (
        <div className="direction-demand">
            <a href="/about#job-demand">
                <Scale label={text.vacancies} value={number.format(count)} fraction={volume / 10} />
                <Scale
                    label={text.competition}
                    value={
                        ratio !== undefined
                            ? text.ratio(number.format(ratio))
                            : days !== undefined
                              ? text.days(days)
                              : text.pending
                    }
                    fraction={competition}
                />
                {ratio !== undefined && cohort ? (
                    <small>
                        {messages.about.marketDemand.figures.applications(
                            number.format(cohort.applications),
                            number.format(cohort.vacancies),
                        )}
                    </small>
                ) : (
                    days !== undefined && <small>{text.proxy}</small>
                )}
                <Scale
                    label={text.popularity}
                    value={text.rank(rank, total)}
                    fraction={count ? (total - rank + 1) / total : 0}
                />
            </a>
            <a href={metric.url}>Alion · {metric.date && date.format(new Date(metric.date))}</a>
        </div>
    );
}
