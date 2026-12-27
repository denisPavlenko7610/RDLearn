import {liveQuery} from 'dexie';
import {useEffect, useState, type Dispatch, type SetStateAction} from 'react';
import {messages} from '../../locales/index.ts';
import {isQuotaExceededError} from './storage-error';
import {AchievementRepository, type AchievementId} from './achievement-repository';
import type {ProgressDatabase} from './database';
import './achievement-announcements.css';

const announcementIds = ['first-launch', 'solution-after-error', 'first-module'] as const;
type AnnouncementId = (typeof announcementIds)[number];
const announcementDurationMs = 5000;

function isAnnouncementId(id: AchievementId): id is AnnouncementId {
    return announcementIds.some(announcementId => announcementId === id);
}

export function AchievementAnnouncements({
    database,
    onStorageWarning,
}: {
    database: ProgressDatabase;
    onStorageWarning: Dispatch<SetStateAction<boolean>>;
}) {
    const [pending, setPending] = useState<AnnouncementId[]>([]);
    const current = pending[0] ?? null;

    useEffect(() => {
        let initialized = false;
        let mounted = true;
        const seen = new Set<AchievementId>();
        const achievements = new AchievementRepository(database);
        const subscription = liveQuery(() => achievements.listEarned()).subscribe({
            next: earned => {
                const ids = earned.map(({id}) => id);
                if (!initialized) {
                    initialized = true;
                    ids.forEach(id => seen.add(id));
                    void achievements.recordFirstLaunch().catch(error => {
                        if (!mounted) return;
                        if (isQuotaExceededError(error)) onStorageWarning(true);
                        else console.error(error);
                    });
                    return;
                }

                const fresh = ids.filter((id): id is AnnouncementId => isAnnouncementId(id) && !seen.has(id));
                ids.forEach(id => seen.add(id));
                if (fresh.length > 0) setPending(currentPending => [...currentPending, ...fresh]);
            },
            error: error => console.error(error),
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, [database, onStorageWarning]);

    useEffect(() => {
        if (pending.length === 0) return;
        const timeout = window.setTimeout(
            () => setPending(announcements => announcements.slice(1)),
            announcementDurationMs,
        );
        return () => window.clearTimeout(timeout);
    }, [pending]);

    if (!current) return null;

    return (
        <div className="achievement-announcement" role="status" aria-live="polite" aria-atomic="true">
            <span className="achievement-announcement-mark" aria-hidden="true">
                ✦
            </span>
            <div>
                <strong>{messages.achievements[current].title}</strong>
                <p>{messages.achievementAnnouncements[current]}</p>
            </div>
        </div>
    );
}