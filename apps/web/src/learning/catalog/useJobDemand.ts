import {useEffect, useState} from 'react';

export interface DemandSnapshot {
    date: string;
    directions: Record<string, {count: number; url: string} | null>;
}

export function useJobDemand() {
    const [snapshot, setSnapshot] = useState<DemandSnapshot>();
    useEffect(() => {
        const controller = new AbortController();
        fetch('/job-demand.json', {signal: controller.signal})
            .then(response => response.ok ? response.json() : undefined)
            .then(data => {
                if (data?.date && data.directions) setSnapshot(data);
            })
            .catch(() => {});
        return () => controller.abort();
    }, []);
    return snapshot;
}

