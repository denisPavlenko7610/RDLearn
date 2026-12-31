import {messages} from '../../locales/index.ts';

const scoreFormat = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 1, maximumFractionDigits: 1});
const text = messages.courseCatalog.direction.demand;

export function JobDemand({score, vacancyScore}: {score?: number; vacancyScore?: number}) {
    const value = score ?? vacancyScore;
    if (value === undefined) return null;
    return (
        <a className="direction-demand" href="/about#job-demand">
            <span>{score === undefined ? text.vacancies : text.label}</span>
            <strong>{scoreFormat.format(value)} / 10</strong>
        </a>
    );
}
