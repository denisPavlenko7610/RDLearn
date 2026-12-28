import {useEffect, useState} from 'react';
import {loadVisits, type MonthVisits} from '../../infrastructure/analytics/visits';
import {messages} from '../../locales/index.ts';

const monthName = new Intl.DateTimeFormat('ru', {month: 'long', year: 'numeric', timeZone: 'UTC'});

/** A quiet line on the support page; nothing is shown until there are numbers. */
export function VisitorsLine() {
    const [months, setMonths] = useState<MonthVisits[]>([]);

    useEffect(() => {
        const controller = new AbortController();
        void loadVisits(controller.signal).then(loaded => loaded && setMonths(loaded));
        return () => controller.abort();
    }, []);

    if (months.length === 0) return null;
    return (
        <div className="info-visitors">
            {months.map(({month, once, few, many, returned}) => (
                <p key={month}>
                    {messages.support.visitors(monthName.format(new Date(`${month}-01`)), once + few + many)}{' '}
                    {messages.support.frequency(once, few, many, returned)}
                </p>
            ))}
        </div>
    );
}
