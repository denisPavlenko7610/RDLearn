import {useEffect, useState} from 'react';
import {loadVisits, type MonthVisits} from '../../infrastructure/analytics/visits';
import {cloudLimits, loadCloudUsage, type CloudUsage} from '../../infrastructure/hosting/cloud-usage';
import {loadPagesUsage, type PagesUsage} from '../../infrastructure/hosting/pages-usage';
import {messages} from '../../locales/index.ts';

const monthName = new Intl.DateTimeFormat('ru', {month: 'long', year: 'numeric', timeZone: 'UTC'});

/** A quiet line on the support page; nothing is shown until there are numbers. */
export function VisitorsLine() {
    const [months, setMonths] = useState<MonthVisits[]>([]);
    const [pagesUsage, setPagesUsage] = useState<PagesUsage | null>(null);
    const [cloudUsage, setCloudUsage] = useState<CloudUsage | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        void loadVisits(controller.signal).then(loaded => loaded && setMonths(loaded));
        void loadPagesUsage(controller.signal).then(loaded => loaded && setPagesUsage(loaded));
        void loadCloudUsage(controller.signal).then(loaded => loaded && setCloudUsage(loaded));
        return () => controller.abort();
    }, []);

    if (months.length === 0 && !pagesUsage && !cloudUsage) return null;
    return (
        <div className="info-visitors">
            {months.map(({month, once, few, many}) => (
                <p key={month}>
                    {messages.support.visitors(monthName.format(new Date(`${month}-01`)), once + few + many)}
                </p>
            ))}
            {cloudUsage && (
                <section className="info-pages-usage">
                    <h2>{messages.support.cloudUsageTitle}</h2>
                    {(['reads', 'writes', 'deletes'] as const).map(kind => (
                        <p key={kind}>
                            {messages.support.cloudUsageToday(
                                messages.support.cloudUsageKinds[kind],
                                cloudUsage[kind],
                                cloudLimits[kind],
                                Math.max(0, cloudLimits[kind] - cloudUsage[kind]),
                            )}
                        </p>
                    ))}
                    {cloudUsage.bytes !== null && (
                        <p>
                            {messages.support.cloudUsageStored(
                                cloudUsage.bytes,
                                cloudLimits.bytes,
                                Math.max(0, cloudLimits.bytes - cloudUsage.bytes),
                            )}
                        </p>
                    )}
                    <p>{messages.support.cloudUsageNote}</p>
                </section>
            )}
            {pagesUsage && (
                <section className="info-pages-usage">
                    <h2>{messages.support.pagesUsageTitle}</h2>
                    <p>
                        {messages.support.pagesUsageProject(
                            messages.support.pagesUsageWeb,
                            pagesUsage.projects.web.files,
                            pagesUsage.fileLimit,
                            Math.max(0, pagesUsage.fileLimit - pagesUsage.projects.web.files),
                            pagesUsage.projects.web.bytes,
                        )}
                    </p>
                    <p>
                        {messages.support.pagesUsageProject(
                            messages.support.pagesUsageRunner,
                            pagesUsage.projects.runner.files,
                            pagesUsage.fileLimit,
                            Math.max(0, pagesUsage.fileLimit - pagesUsage.projects.runner.files),
                            pagesUsage.projects.runner.bytes,
                        )}
                    </p>
                    <p>
                        {messages.support.pagesUsageNote}{' '}
                        <a href="https://developers.cloudflare.com/pages/platform/limits/" rel="noreferrer">
                            {messages.support.pagesUsageLink}
                        </a>
                    </p>
                </section>
            )}
        </div>
    );
}
