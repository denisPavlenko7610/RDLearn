import {useState} from 'react';
import {MissingContent} from '../../components/ContentRoute';
import {Page, PageHeader} from '../../components/Page';
import {messages} from '../../locales/index.ts';
import type {CourseManifest, CoursePreview, TrackPreview} from '../content/preview-content';
import {coursesOfBranch, lessonsOfCourses, readBranch, saveBranch} from './branches';
import {DirectionRoute} from './DirectionRoute';
import {LessonProgress} from './LessonProgress';
import {useCompletedLessons} from './useCompletedLessons';

const text = messages.courseCatalog;

function DirectionMap({track, courses}: {track: TrackPreview; courses: CoursePreview[]}) {
    const {completed, failed} = useCompletedLessons();
    const [branch, setBranch] = useState(() => readBranch(track));
    const nodes = coursesOfBranch(track, branch);
    const choose = (id: string) => {
        saveBranch(track.id, id);
        setBranch(id);
    };
    return (
        <div className="course-layout">
            <section className="card course-aside" aria-labelledby="direction-progress-title">
                <h2 id="direction-progress-title">{text.direction.progress}</h2>
                {failed && <p role="alert">{messages.course.progressError}</p>}
                <LessonProgress lessonIds={lessonsOfCourses(nodes, courses)} completed={completed} />
                <p>{text.direction.ready(nodes.filter(({hasPackage}) => hasPackage).length, nodes.length)}</p>
            </section>
            <section className="card direction-map course-modules" aria-labelledby="direction-map-title">
                <h2 id="direction-map-title">{text.direction.map}</h2>
                <DirectionRoute
                    track={track}
                    nodes={nodes}
                    courses={courses}
                    completed={completed}
                    branch={branch}
                    onChooseBranch={choose}
                />
            </section>
        </div>
    );
}

/** The road map of one direction. */
export function DirectionPage({id, courses, tracks = []}: Pick<CourseManifest, 'courses' | 'tracks'> & {id: string}) {
    const track = tracks.find(candidate => candidate.id === id);
    if (!track) return <MissingContent />;
    const {title, description, notice} = track;
    return (
        <Page className="direction-page" crumbs={[{label: text.title, href: '/learn'}, {label: title}]}>
            {notice && (
                <p className="direction-notice" role="note">
                    {notice}
                </p>
            )}
            <PageHeader eyebrow={text.direction.eyebrow} title={title} description={description} character="mira" />
            <DirectionMap key={id} track={track} courses={courses} />
        </Page>
    );
}
