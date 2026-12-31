const scoreFormat = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 1, maximumFractionDigits: 1});

export function JobDemand({score}: {score?: number}) {
    return (
        <a className="direction-demand" href="/about#job-demand">
            <span>Востребованность</span>
            <strong>{score === undefined ? 'Нет данных' : scoreFormat.format(score) + ' / 10'}</strong>
        </a>
    );
}
