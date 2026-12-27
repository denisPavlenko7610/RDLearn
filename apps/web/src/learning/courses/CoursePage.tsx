import {courseGuide} from '../story/course-guide';
import {useEffect, useState} from 'react';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {NextStepCard} from '../../components/NextStepCard';
import {Page, PageHeader} from '../../components/Page';
import {messages} from '../../locales/index.ts';
import {calculateCourseProgress, type CourseProgress} from './course-progress';
import {findNextStep, loadNextStepProgress, type NextStep} from '../journey/next-step';
import {buildCourseMap, type MapDistrict} from './course-map';
import {CourseMap} from './CourseMap';
import {currentModuleId, sceneOfModule} from '../story/scene';
import type {CoursePackage} from '../content/preview-content';
import {readStoryEnabled} from '../story/story-mode';
import './course-page.css';

type ProgressState =
    | {
          course: CoursePackage;
          status: 'ready';
          progress: CourseProgress;
          nextStep: NextStep | null;
          districts: MapDistrict[];
      }
    | {course: CoursePackage; status: 'error'};

export function CoursePage({course}: {course: CoursePackage}) {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const [progressState, setProgressState] = useState<ProgressState>();
    const currentProgressState = progressState?.course === course ? progressState : undefined;
    const courseProgress = currentProgressState?.status === 'ready' ? currentProgressState.progress : undefined;
    const nextStep = currentProgressState?.status === 'ready' ? currentProgressState.nextStep : null;
    const progressFailed = currentProgressState?.status === 'error';

    useEffect(() => {
        let active = true;
        void loadNextStepProgress(database)
            .then(progress => {
                if (!active) return;
                const step = findNextStep(course, progress);
                setProgressState({
                    course,
                    status: 'ready',
                    progress: calculateCourseProgress(course, progress.exercises),
                    nextStep: step,
                    districts: buildCourseMap(course, progress, step),
                });
            })
            .catch(() => {
                if (active) setProgressState({course, status: 'error'});
            });
        return () => {
            active = false;
        };
    }, [course, database, progressRevision]);

    const [storyEnabled] = useState(readStoryEnabled);
    const districts =
        currentProgressState?.status === 'ready' ? currentProgressState.districts : buildCourseMap(course);

    const completion = courseProgress?.percentage ?? null;

    return (
        <Page
            className="course-page"
            scene={sceneOfModule(currentModuleId(districts))}
            crumbs={[{label: messages.course.courseCatalog, href: '/learn'}, {label: course.title}]}
        >
            <PageHeader
                character={courseGuide(course.id) ?? 'ren'}
                eyebrow={course.availability === 'preview' ? messages.course.preview : undefined}
                title={course.title}
                description={course.description}
            />
            <div className="course-layout">
                <div className="course-aside">
                    {nextStep && <NextStepCard step={nextStep} />}
                    {course.outcome && (
                        <section className="card" aria-labelledby="course-outcome-title">
                            <h2 id="course-outcome-title">{messages.course.outcomeTitle}</h2>
                            <p>{course.outcome}</p>
                        </section>
                    )}
                    <section className="card" aria-labelledby="course-progress-title">
                        <h2 id="course-progress-title">{messages.course.progressLabel}</h2>
                        {completion !== null && (
                            <>
                                <strong className="course-percentage">{completion}%</strong>
                                <progress aria-label={messages.course.progressLabel} max="100" value={completion} />
                            </>
                        )}
                        <p role={progressFailed ? 'alert' : 'status'}>
                            {progressFailed
                                ? messages.course.progressError
                                : courseProgress
                                  ? courseProgress.percentage === null
                                      ? messages.course.noRequiredExercises
                                      : messages.course.progress(
                                            courseProgress.completedCount,
                                            courseProgress.totalCount,
                                        )
                                  : messages.course.loadingProgress}
                        </p>
                    </section>
                    <section className="card" aria-labelledby="course-prerequisites-title">
                        <h2 id="course-prerequisites-title">{messages.course.prerequisitesTitle}</h2>
                        {course.prerequisites === undefined ? (
                            <p>{messages.course.prerequisitesUnspecified}</p>
                        ) : course.prerequisites.length === 0 ? (
                            <p>{messages.course.noPrerequisites}</p>
                        ) : (
                            <ul>
                                {course.prerequisites.map(prerequisite => (
                                    <li key={prerequisite}>{prerequisite}</li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
                <CourseMap
                    course={course}
                    districts={districts}
                    storyEnabled={storyEnabled}
                    openFirst={progressFailed}
                />
            </div>
        </Page>
    );
}
