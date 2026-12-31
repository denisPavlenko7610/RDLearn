import type {DemandSnapshot} from './useJobDemand';

const number = new Intl.NumberFormat('ru-RU');
const date = new Intl.DateTimeFormat('ru-RU', {dateStyle: 'medium', timeZone: 'UTC'});

export function JobDemand({id, snapshot}: {id: string; snapshot?: DemandSnapshot}) {
    const row = snapshot?.directions[id];
    if (!snapshot || row === undefined) return null;
    if (row === null) return <small>Alion не вернул число вакансий</small>;
    const maximum = Math.max(1, ...Object.values(snapshot.directions).map(item => item?.count ?? 0));
    return (
        <div className="direction-demand">
            <div className="direction-demand-count">
                <span>Открытые вакансии</span>
                <strong>{number.format(row.count)}</strong>
            </div>
            <meter aria-label="Число вакансий относительно лидера каталога" max={maximum} value={row.count} />
            <small>
                Мир, <a href={row.url}>Alion</a> · <time dateTime={snapshot.date}>{date.format(new Date(snapshot.date))}</time>
            </small>
        </div>
    );
}
