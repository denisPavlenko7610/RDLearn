import {useEffect, useState} from 'react';
import {loadVisits, type MonthVisits} from '../../infrastructure/analytics/visits';
import {loadPagesUsage, type PagesUsage} from '../../infrastructure/hosting/pages-usage';
import {messages} from '../../locales/index.ts';

const monthName = new Intl.DateTimeFormat('ru', {month: 'long', year: 'numeric', timeZone: 'UTC'});

export function VisitorsLine() {
    const [months, setMonths] = useState<MonthVisits[]>([]);
    const [pagesUsage, setPagesUsage] = useState<PagesUsage | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        void loadVisits(controller.signal).then(loaded => loaded && setMonths(loaded));
        void loadPagesUsage(controller.signal).then(loaded => loaded && setPagesUsage(loaded));
        return () => controller.abort();
    }, []);

    return (
        <section aria-labelledby="progress-platform-statistics-title" className="progress-platform-statistics">
            <h2 id="progress-platform-statistics-title">{messages.progress.siteStatistics}</h2>
            {months.map(({month, once, few, many}) => (
                <p key={month}>
                    {messages.progress.visitors(monthName.format(new Date(`${month}-01`)), once + few + many)}
                </p>
            ))}
            {pagesUsage && (
                <section aria-labelledby="progress-platform-limits-title" className="progress-platform-limits">
                    <h3 id="progress-platform-limits-title">{messages.progress.limitsTitle}</h3>
                    <p>
                        {messages.progress.siteUsageProject(
                            messages.progress.siteUsageWeb,
                            pagesUsage.projects.web.files,
                            pagesUsage.fileLimit,
                            Math.max(0, pagesUsage.fileLimit - pagesUsage.projects.web.files),
                            pagesUsage.projects.web.bytes,
                        )}
                    </p>
                    <p>
                        {messages.progress.siteUsageProject(
                            messages.progress.siteUsageRunner,
                            pagesUsage.projects.runner.files,
                            pagesUsage.fileLimit,
                            Math.max(0, pagesUsage.fileLimit - pagesUsage.projects.runner.files),
                            pagesUsage.projects.runner.bytes,
                        )}
                    </p>
                </section>
            )}
        </section>
    );
}
