import {DistrictArt} from '../../components/companions/DistrictArt';
import {Icon} from '../../components/Icon';
import {messages} from '../../locales/index.ts';
import {moduleCheckPath} from '../review/module-check';
import type {MapDistrict, MapLesson} from './course-map';
import {lessonPath, type CoursePackage} from '../content/preview-content';

const text = messages.course.map;

export interface CourseMapProps {
    course: CoursePackage;
    districts: readonly MapDistrict[];
    /** Without the story the districts are ordinary modules: no names and no drawings. */
    storyEnabled: boolean;
    /** Opens the first module when the learner's place is unknown. */
    openFirst: boolean;
}

/** The whole course as a way from top to bottom. */
export function CourseMap({course, districts, storyEnabled, openFirst}: CourseMapProps) {
    return (
        <div className="course-modules" role="region" aria-label={text.title}>
            {districts.map((district, index) => (
                <District
                    key={district.id}
                    courseId={course.id}
                    district={district}
                    number={index + 1}
                    storyEnabled={storyEnabled}
                    open={district.state === 'now' || (openFirst && index === 0)}
                />
            ))}
            {course.id === 'csharp-basic' && (
                <section className="course-fork" aria-labelledby="course-fork-title">
                    <h2 id="course-fork-title">{text.forkTitle}</h2>
                    <p>{text.forkDescription}</p>
                    <ul>
                        {text.routes.map(route => (
                            <li className="card" key={route.id}>
                                <span className="badge">{text.forkState}</span>
                                <h3>{route.title}</h3>
                                <p>{route.description}</p>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}

interface DistrictProps {
    courseId: string;
    district: MapDistrict;
    number: number;
    storyEnabled: boolean;
    open: boolean;
}

function District({courseId, district, number, storyEnabled, open}: DistrictProps) {
    const name = storyEnabled ? text.districts[district.id] : undefined;
    const heading = (
        <>
            {storyEnabled && <DistrictArt id={district.id} />}
            <div className="district-copy">
                <p className="district-eyebrow">
                    {messages.course.moduleNumber(number)}
                    {name && ` · ${name}`}
                </p>
                <h2>{district.title}</h2>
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
        <section className="card district" data-state={district.state}>
            {district.lessons.length === 0 ? (
                <div className="district-head">{heading}</div>
            ) : (
                <details open={open}>
                    <summary className="district-head">{heading}</summary>
                    <ol className="row-list">
                        {district.lessons.map((lesson, index) => (
                            <LessonRow key={lesson.id} courseId={courseId} lesson={lesson} number={index + 1} />
                        ))}
                    </ol>
                    {district.checkable && district.state !== 'done' && district.state !== 'caught-up' && (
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

function LessonRow({courseId, lesson, number}: {courseId: string; lesson: MapLesson; number: number}) {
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
                <a href={lessonPath(courseId, lesson.slug)} aria-current={lesson.here ? 'step' : undefined}>
                    {lesson.title}
                </a>
                <span className="row-meta">{facts.join(' · ')}</span>
            </div>
            {lesson.here && <span className="map-here">{text.here}</span>}
            <Icon name="arrow" size={18} />
        </li>
    );
}
