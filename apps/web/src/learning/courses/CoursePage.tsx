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
import {CourseCity} from './CourseCity';
import {LevelLadder} from './LevelLadder';
import {useCourseLanguage} from '../content/course-language.ts';
import {LanguageChoice} from '../content/LanguageChoice';
import {LevelLock} from './LevelLock';
import {findLock} from './levels';
import {useLadders} from './useLadders';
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
    | { course: CoursePackage; status: 'error' };

export function CoursePage({course}: { course: CoursePackage }) {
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

    const [chosenLanguage, chooseLanguage] = useCourseLanguage();
    const [storyEnabled] = useState(readStoryEnabled);
    const completion = courseProgress?.percentage ?? null;

    const levels = useLadders({courseId: course.id});
    const ladder =
        levels.status === 'ready'
            ? levels.ladders.find(({levels}) => levels.some(({courseId}) => courseId === course.id))
            : undefined;
    const numbers = ladder?.levels.filter(({courseId}) => courseId === course.id).map(({number}) => number) ?? [];
    const free = new URLSearchParams(window.location.search).get('free') === '1';
    const lockedBy = free ? undefined : findLock(ladder, course.id);
    // A closed level has no current place yet, all of it lies ahead.
    const districts =
        currentProgressState?.status === 'ready' && !lockedBy ? currentProgressState.districts : buildCourseMap(course);

    return (
        <Page
            className="course-page"
            scene={sceneOfModule(currentModuleId(districts))}
            crumbs={[{label: messages.course.courseCatalog, href: '/learn'}, {label: course.title}]}
        >
            <PageHeader
                character={courseGuide(course.id) ?? 'ren'}
                eyebrow={ladder && messages.levels.position(numbers, ladder.levels.length)}
                title={course.title}
                description={course.description}
            />
            {course.languages && (
                <div className="card course-language">
                    <LanguageChoice
                        languages={course.languages}
                        value={course.languages.find(id => id === chosenLanguage) ?? course.languages[0]}
                        onChange={chooseLanguage}
                    />
                </div>
            )}
            <div className="course-layout">
                <div className="course-aside">
                    {lockedBy && <LevelLock previous={lockedBy}/>}
                    {!lockedBy && nextStep && <NextStepCard step={nextStep}/>}
                    <section className="card" aria-labelledby="course-progress-title">
                        <h2 id="course-progress-title">{messages.course.progressLabel}</h2>
                        {completion !== null && (
                            <>
                                <strong className="course-percentage">{completion}%</strong>
                                <progress aria-label={messages.course.progressLabel} max="100" value={completion}/>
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
                </div>
                <CourseMap
                    course={course}
                    districts={districts}
                    storyEnabled={storyEnabled}
                    openFirst={progressFailed || lockedBy !== undefined}
                    locked={lockedBy !== undefined}
                />
            </div>
            {course.id === 'csharp-basic' && storyEnabled && !lockedBy && courseProgress && (
                <CourseCity course={course} completed={courseProgress.completedExerciseIds}/>
            )}
            {ladder && <LevelLadder ladder={ladder} currentCourseId={course.id}/>}
        </Page>
    );
}