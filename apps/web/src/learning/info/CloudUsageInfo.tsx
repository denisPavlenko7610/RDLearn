import {useEffect, useState} from 'react';
import {cloudLimits, loadCloudUsage, type CloudUsage} from '../../infrastructure/hosting/cloud-usage';
import {messages} from '../../locales/index.ts';

const statisticsDate = new Intl.DateTimeFormat('ru', {dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC'});

export function CloudUsageInfo() {
    const [cloudUsage, setCloudUsage] = useState<CloudUsage | null>();

    useEffect(() => {
        const controller = new AbortController();
        void loadCloudUsage(controller.signal).then(loaded => {
            if (!controller.signal.aborted) setCloudUsage(loaded);
        });
        return () => controller.abort();
    }, []);

    return (
        <section className="info-cloud-usage">
            <h2>{messages.support.cloudUsageTitle}</h2>
            <p aria-live="polite">
                {cloudUsage === undefined
                    ? messages.support.cloudUsageLoading
                    : cloudUsage?.bytes == null
                      ? messages.support.cloudUsageUnavailable(cloudLimits.bytes)
                      : messages.support.cloudUsageStored(
                            cloudUsage.bytes,
                            cloudLimits.bytes,
                            Math.max(0, cloudLimits.bytes - cloudUsage.bytes),
                        )}
            </p>
            {cloudUsage && (
                <p>
                    {cloudUsage.stale
                        ? messages.support.cloudUsageStale(statisticsDate.format(new Date(cloudUsage.asOf)))
                        : messages.support.cloudUsageAsOf(statisticsDate.format(new Date(cloudUsage.asOf)))}
                </p>
            )}
            {cloudUsage && (
                <>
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
                    <p>{messages.support.cloudUsageNote}</p>
                </>
            )}
        </section>
    );
}
