import {Suspense, use, useEffect, useState} from 'react';
import {loadContent} from '../../components/content-cache';
import type {CourseManifest} from '../content/preview-content';
import {demandScores} from '../catalog/demand-scores';
import {useJobDemand, type DemandSnapshot} from '../catalog/useJobDemand';

const number = new Intl.NumberFormat('ru-RU');
const score = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 1, maximumFractionDigits: 1});
const date = new Intl.DateTimeFormat('ru-RU', {dateStyle: 'medium', timeZone: 'UTC'});

function MarketFigures({snapshot}: {snapshot: DemandSnapshot}) {
    const content = use(loadContent<CourseManifest>('/api/v1/courses'));
    if (content.status !== 'ready') return null;
    const sample = snapshot.competition;
    const scores = demandScores(sample);

    return (
        <>
            <p>Открытые вакансии по данным Alion на <time dateTime={snapshot.date}>{date.format(new Date(snapshot.date))}</time>.</p>
            {sample && (
                <p>Отклики по данным <a href={sample.sourceUrl}>{sample.source}</a>. Охват — {sample.coverage}.
                    Вакансии опубликованы с {date.format(new Date(sample.start))} до {date.format(new Date(sample.end))}.</p>
            )}
            <ul className="market-figures">
                {content.content.tracks?.filter(track => !track.start).map(({id, title}) => {
                    const row = snapshot.directions[id];
                    const cohort = sample?.directions[id];
                    const value = scores.get(id);
                    return (
                        <li key={id}>
                            <strong>{title}</strong>
                            <span>{row ? <a href={row.url}>{number.format(row.count)} открытых вакансий</a> : 'Число открытых вакансий недоступно'}</span>
                            {cohort && <span>{number.format(cohort.applications)} откликов на {number.format(cohort.vacancies)} вакансий
                                {value !== undefined && ' · ' + score.format(value) + ' / 10'}</span>}
                        </li>
                    );
                })}
            </ul>
        </>
    );
}

export function MarketDemandInfo() {
    const snapshot = useJobDemand();
    const [showFigures, setShowFigures] = useState(false);
    useEffect(() => {
        if (window.location.hash === '#job-demand') document.getElementById('job-demand')?.scrollIntoView();
    }, []);
    return (
        <section id="job-demand" className="info-section">
            <h2>Как считаем востребованность направлений</h2>
            <p>Балл учитывает объём найма и конкуренцию в выборке с подтверждёнными откликами. Для каждой вакансии
                учитываем отправленные заявки за первые 14 дней после публикации.</p>
            <p>Делим число вакансий на единицу плюс среднее число откликов на вакансию. Лидер сравнения получает 10 баллов,
                у остальных балл пропорционален результату. Для сравнения нужно минимум два направления
                с 30 вакансиями каждое. Охват и период у них общие.</p>
            <p>Alion даёт отдельный замер открытых вакансий. Отклики для расчёта должны относиться к тем же вакансиям,
                которые посчитаны в выборке с откликами. Балл описывает эту выборку и меняется при её обновлении.</p>
            {(!snapshot || !snapshot.competition) && <p>Источник подтверждённых откликов пока не подключён. Балл недоступен.</p>}
            {snapshot && (
                <details onToggle={event => setShowFigures(event.currentTarget.open)}>
                    <summary>Данные по направлениям</summary>
                    <Suspense fallback={null}>
                        {showFigures && <MarketFigures snapshot={snapshot} />}
                    </Suspense>
                </details>
            )}
        </section>
    );
}
