import {useEffect, useState} from 'react';
import {PlaceArt} from '../../components/companions/PlaceArt';
import {Icon} from '../../components/Icon';
import {messages} from '../../locales/index.ts';
import {moduleCheckPath} from '../review/module-check';
import {places} from '../../locales/ru-places.ts';
import type {MapDistrict, MapLesson} from './course-map';
import {modulePlaces} from './places.ts';
import {lessonPath, type CoursePackage} from '../content/preview-content';

const text = messages.course.map;

export interface CourseMapProps {
    course: CoursePackage;
    districts: readonly MapDistrict[];
    /** Without the story the districts are ordinary modules: no names and no drawings. */
    storyEnabled: boolean;
    /** Opens the first module when the learner's place is unknown. */
    openFirst: boolean;
    /** The level is closed: the topics are visible, but they do not open. */
    locked: boolean;
}

/** The whole course as a way from top to bottom. */
export function CourseMap({course, districts, storyEnabled, openFirst, locked}: CourseMapProps) {
    // A link from a level leads to its first module.
    const [linked, setLinked] = useState(() => window.location.hash.slice(1));
    useEffect(() => {
        const follow = () => setLinked(window.location.hash.slice(1));
        window.addEventListener('hashchange', follow);
        return () => window.removeEventListener('hashchange', follow);
    }, []);
    useEffect(() => {
        document.getElementById(linked)?.scrollIntoView();
    }, [linked]);
    return (
        <div className="course-modules" role="region" aria-label={text.title}>
            {districts.map((district, index) => (
                <District
                    key={district.id}
                    courseId={course.id}
                    district={district}
                    number={index + 1}
                    storyEnabled={storyEnabled}
                    locked={locked}
                    open={district.id === linked || (!linked && district.state === 'now') || (openFirst && index === 0)}
                />
            ))}
        </div>
    );
}

interface DistrictProps {
    courseId: string;
    district: MapDistrict;
    number: number;
    storyEnabled: boolean;
    locked: boolean;
    open: boolean;
}

function District({courseId, district, number, storyEnabled, locked, open}: DistrictProps) {
    const place = storyEnabled ? modulePlaces[district.id] : undefined;
    const heading = (
        <>
            {place && <PlaceArt place={place} lit={['now', 'done', 'caught-up'].includes(district.state)} />}
            <div className="district-copy">
                {place && <p className="district-eyebrow">{places[place]}</p>}
                <h2>
                    {number}. {district.title}
                </h2>
                {district.description && <p>{district.description}</p>}
                <p className="district-facts">
                    <span className="badge district-state">
                        {(district.state === 'done' ||
                            district.state === 'caught-up' ||
                            district.state === 'known') && <Icon name="check" size={16} />}
                        {district.state === 'now' && <Icon name="arrow" size={16} />}
                        {text.states[district.state]}
                    </span>
                    {district.minutes !== undefined && <span>{messages.course.duration(district.minutes)}</span>}
                    {district.doneCount > 0 && district.state !== 'done' && (
                        <span>{text.lessonsDone(district.doneCount, district.lessons.length)}</span>
                    )}
                </p>
            </div>
        </>
    );

    return (
        <section id={district.id} className="card district" data-state={district.state}>
            {district.lessons.length === 0 ? (
                <div className="district-head">{heading}</div>
            ) : (
                <details open={open}>
                    <summary className="district-head">{heading}</summary>
                    <ol className="row-list">
                        {district.lessons.map((lesson, index) => (
                            <LessonRow
                                key={lesson.id}
                                href={locked ? undefined : lessonPath(courseId, lesson.slug)}
                                lesson={lesson}
                                number={`${number}.${index + 1}`}
                            />
                        ))}
                    </ol>
                    {!locked && district.checkable && district.state !== 'done' && district.state !== 'caught-up' && (
                        <p className="district-more">
                            <a href={moduleCheckPath(courseId, district.id)}>
                                {district.state === 'known'
                                    ? messages.moduleCheck.openKnown
                                    : messages.moduleCheck.open}
                            </a>
                        </p>
                    )}
                    {district.moreSoon && <p className="district-more">{text.moreSoon}</p>}
                </details>
            )}
        </section>
    );
}

function LessonRow({href, lesson, number}: {href?: string; lesson: MapLesson; number: string}) {
    const facts = [
        lesson.done && text.lessonDone,
        lesson.minutes !== undefined && messages.course.duration(lesson.minutes),
        messages.course.exerciseCount(lesson.solvedCount, lesson.exerciseCount),
        lesson.updated && messages.course.exercisesUpdated,
    ].filter(Boolean);
    return (
        <li className={lesson.here ? 'here' : undefined}>
            <span className={'row-marker' + (lesson.done ? ' done' : '')} aria-hidden="true">
                {lesson.done ? <Icon name="check" size={16} /> : number}
            </span>
            <div className="map-lesson">
                {href ? (
                    <a href={href} aria-current={lesson.here ? 'step' : undefined}>
                        {lesson.title}
                    </a>
                ) : (
                    <span>{lesson.title}</span>
                )}
                <span className="row-meta">{facts.join(' · ')}</span>
            </div>
            {href && lesson.here && <span className="map-here">{text.here}</span>}
            <Icon name={href ? 'arrow' : 'lock'} size={18} />
        </li>
    );
}
