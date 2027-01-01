import {messages} from '../../locales/index.ts';
import {hasUpdatedRequiredExercises, type CourseProgress} from './course-progress';

export function CourseProgressSummary({
    progress,
    failed,
}: {
    progress: CourseProgress | undefined;
    failed: boolean;
}) {
    return (
        <section className="card" aria-labelledby="course-progress-title">
            <h2 id="course-progress-title">{messages.course.progressLabel}</h2>
            {progress?.percentage !== null && progress?.percentage !== undefined && (
                <>
                    <strong className="course-percentage">{progress.percentage}%</strong>
                    <progress aria-label={messages.course.progressLabel} max="100" value={progress.percentage}/>
                </>
            )}
            <p role={failed ? 'alert' : 'status'}>
                {failed
                    ? messages.course.progressError
                    : progress
                        ? progress.percentage === null
                            ? messages.course.noRequiredExercises
                            : messages.course.progress(progress.completedCount, progress.totalCount)
                        : messages.course.loadingProgress}
            </p>
            {hasUpdatedRequiredExercises(progress) && (
                <p className="course-progress-revision" role="note">
                    {messages.course.revisionProgressNotice}
                </p>
            )}
        </section>
    );
}