import {useEffect} from 'react';
import {LoadingState, Page, PageHeader} from '../../components/Page';
import {messages} from '../../locales/index.ts';
import type {CourseManifest} from '../content/preview-content';
import {LevelLadder} from '../courses/LevelLadder';
import {useLadders} from '../courses/useLadders';
import {CourseTracks} from './CourseTracks';
import {IntroductionCard} from './IntroductionCard';
import './course-catalog.css';

/** The learning map: levels of every subject, then the directions built from them. */
export function CourseCatalog({courses, tracks = []}: Pick<CourseManifest, 'courses' | 'tracks'>) {
    const state = useLadders();
    const directions = tracks.filter(track => track.courses);
    // A link to a part of this page arrives before the levels above it have their height.
    const laidOut = state.status !== 'loading';
    useEffect(() => {
        if (laidOut) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }, [laidOut]);
    return (
        <Page className="course-catalog" crumbs={[{label: messages.courseCatalog.title}]}>
            <PageHeader
                title={messages.courseCatalog.title}
                description={messages.courseCatalog.description}
                character="mira"
            />
            <IntroductionCard />
            {state.status === 'ready' ? (
                <div className="learning-map">
                    {state.ladders.map(ladder => (
                        <LevelLadder key={ladder.id} ladder={ladder} />
                    ))}
                </div>
            ) : state.status === 'loading' ? (
                <LoadingState label={messages.levels.loading} />
            ) : (
                <>
                    <p role="alert">{messages.course.progressError}</p>
                    <ul>
                        {courses.map(course => (
                            <li key={course.id}>
                                <a href={'/learn/' + course.id}>{course.title}</a>
                            </li>
                        ))}
                    </ul>
                </>
            )}
            {directions.length > 0 && <CourseTracks tracks={directions} courses={courses} />}
        </Page>
    );
}
