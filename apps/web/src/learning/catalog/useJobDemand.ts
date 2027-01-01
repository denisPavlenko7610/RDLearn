import {useEffect, useState} from 'react';

export interface CompetitionSample {
    source: string;
    sourceUrl: string;
    coverage: string;
    start: string;
    end: string;
    directions: Record<string, {vacancies: number; applications: number}>;
}

export interface JobFilter {
    role?: string;
    technology?: string;
    query?: string;
}

export interface JobSearch {
    filter: JobFilter;
    count: number | null;
    url?: string;
    date?: string;
    medianDays?: number;
    closed?: number;
}

export interface DemandSnapshot {
    filters?: Record<string, JobFilter[]>;
    competition?: CompetitionSample;
    date: string;
    directions: Record<string, {
        count: number;
        url: string;
        date?: string;
        filter: JobFilter;
        searches: JobSearch[];
        medianDays?: number;
        closed?: number;
    } | null>;
}

export function useJobDemand() {
    const [snapshot, setSnapshot] = useState<DemandSnapshot>();
    useEffect(() => {
        const controller = new AbortController();
        fetch('/job-demand.json', {signal: controller.signal})
            .then(response => (response.ok ? response.json() : undefined))
            .then(data => {
                if (data?.date && data.directions) setSnapshot(data);
            })
            .catch(() => {});
        return () => controller.abort();
    }, []);
    return snapshot;
}
