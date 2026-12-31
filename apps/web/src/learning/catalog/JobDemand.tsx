import {messages} from '../../locales/index.ts';

const scoreFormat = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 1, maximumFractionDigits: 1});
const text = messages.courseCatalog.direction.demand;

export function JobDemand({score}: {score?: number}) {
    return (
        <a className="direction-demand" href="/about#job-demand">
            <span>{text.label}</span>
            <strong>{score === undefined ? text.noData : scoreFormat.format(score) + ' / 10'}</strong>
        </a>
    );
}
