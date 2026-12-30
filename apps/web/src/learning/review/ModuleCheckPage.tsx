import {courseGuide} from '../story/course-guide';
import {useEffect, useRef, useState} from 'react';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import {NextStepCard} from '../../components/NextStepCard';
import {LoadingState, Page, PageHeader, StateCard} from '../../components/Page';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {LessonAsk} from '../lessons/activities/LessonAsk';
import {LessonFill} from '../lessons/activities/LessonFill';
import {LessonPredict} from '../lessons/activities/LessonPredict';
import {LessonQuiz} from '../lessons/activities/LessonQuiz';
import {
    checkPassCount,
    findKnownModules,
    isExerciseChecked,
    moduleKey,
    planModuleCheck,
    saveModuleCheck,
    type ModuleCheckPlan,
} from './module-check';
import {findNextStep, loadNextStepProgress, type NextStep} from '../journey/next-step';
import {exercisePath, lessonPath, type CoursePackage, type LessonPreview} from '../content/preview-content';
import {readReviewQuestions, type ReviewQuestion} from './review-questions';
import '../lessons/lesson-page.css';
import './review-page.css';

const text = messages.moduleCheck;

interface CheckQuestion {
    question: ReviewQuestion;
    lessonSlug: string;
}

interface Mark {
    state: 'none' | 'passed' | 'known';
    nextStep: NextStep | null;
}

async function loadQuestions(courseId: string, plan: ModuleCheckPlan): Promise<CheckQuestion[]> {
    const slugs = [...new Set(plan.questions.map(({lessonSlug}) => lessonSlug))];
    const lessons = await Promise.all(
        slugs.map(async slug => {
            const response = await fetch(`/api/v1/lessons/${courseId}/${slug}`);
            if (!response.ok) throw new Error('Lesson request failed.');
            return (await response.json()) as LessonPreview;
        }),
    );
    const available = new Map(
        lessons.flatMap(lesson => readReviewQuestions(lesson.markdown).map(question => [question.id, question])),
    );
    return plan.questions.map(({id, lessonSlug}) => {
        const question = available.get(id);
        if (!question) throw new Error('Question is missing: ' + id);
        return {question, lessonSlug};
    });
}

function QuestionStep({question, onAnswer}: { question: ReviewQuestion; onAnswer: (correct: boolean) => void }) {
    if (question.kind === 'quiz') return <LessonQuiz quiz={question.quiz} onAnswer={onAnswer}/>;
    if (question.kind === 'predict') return <LessonPredict predict={question.predict} onAnswer={onAnswer}/>;
    if (question.kind === 'ask') return <LessonAsk ask={question.ask} onAnswer={onAnswer} />;
    return <LessonFill fill={question.fill} onAnswer={onAnswer}/>;
}

interface QuestionsProps {
    course: CoursePackage;
    questions: readonly CheckQuestion[];
    onPassed: () => Promise<unknown>;
}

function Questions({course, questions, onPassed}: QuestionsProps) {
    /** The first answer to each question that was answered. */
    const [answers, setAnswers] = useState<boolean[]>([]);
    const [position, setPosition] = useState(0);
    const [saveFailed, setSaveFailed] = useState(false);
    const step = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (position > 0) step.current?.focus();
    }, [position]);

    const correct = answers.filter(Boolean).length;

    if (position === questions.length) {
        const missed = questions[answers.indexOf(false)];
        const lesson = course.modules
            .flatMap(module => module.lessons)
            .find(candidate => candidate.slug === missed?.lessonSlug);
        return (
            <StateCard icon="book" title={<h2>{text.failedTitle}</h2>}>
                <p>{text.failed(correct, questions.length)}</p>
                {lesson && (
                    <a className="button-primary" href={lessonPath(course.id, lesson.slug)}>
                        {text.startFrom(lesson.title)}
                    </a>
                )}
                <Button
                    onClick={() => {
                        setAnswers([]);
                        setPosition(0);
                    }}
                >
                    {text.again}
                </Button>
            </StateCard>
        );
    }

    const answered = answers.length > position;
    const last = position + 1 === questions.length;
    const positionLabel = messages.review.position(position + 1, questions.length);

    function goOn() {
        if (last && correct >= checkPassCount) {
            setSaveFailed(false);
            onPassed().catch(() => setSaveFailed(true));
            return;
        }
        setPosition(position + 1);
    }

    return (
        <div className="card review-step" ref={step} tabIndex={-1} role="group" aria-label={positionLabel}>
            <p className="review-position">{positionLabel}</p>
            <QuestionStep
                key={questions[position].question.id}
                question={questions[position].question}
                onAnswer={value => setAnswers(all => (all.length > position ? all : [...all, value]))}
            />
            {saveFailed && <p role="alert">{text.saveError}</p>}
            {answered && (
                <div className="review-actions">
                    <Button variant="primary" onClick={goOn}>
                        {last ? messages.review.finish : messages.review.next}
                    </Button>
                </div>
            )}
        </div>
    );
}

export function ModuleCheckPage({course, moduleId}: { course: CoursePackage; moduleId: string }) {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const module = course.modules.find(({id}) => id === moduleId);
    const [plan] = useState(() => (module ? planModuleCheck(module) : null));
    const [questions, setQuestions] = useState<CheckQuestion[]>();
    const [mark, setMark] = useState<Mark>();
    const [failed, setFailed] = useState(false);
    const [saved, setSaved] = useState(0);

    useEffect(() => {
        if (!plan) return;
        let active = true;
        void loadQuestions(course.id, plan)
            .then(loaded => {
                if (active) setQuestions(loaded);
            })
            .catch(() => {
                if (active) setFailed(true);
            });
        return () => {
            active = false;
        };
    }, [course.id, plan]);

    useEffect(() => {
        let active = true;
        void Promise.all([loadNextStepProgress(database), database.moduleChecks.get([course.id, moduleId])])
            .then(([progress, check]) => {
                if (!active) return;
                const current = check?.passed === true && (
                    course.assessmentRevision === undefined || (
                        check.assessmentRevision === course.assessmentRevision &&
                        check.creditRevision === course.creditRevision &&
                        plan !== null &&
                        check.exerciseId === plan.exercise.id &&
                        check.exerciseRevision === plan.exercise.revision
                    )
                );
                const known = course.assessmentRevision !== undefined && plan
                    ? isExerciseChecked(plan.exercise, progress.exercises.find(record => record.exerciseId === plan.exercise.id))
                    : findKnownModules(progress.checks ?? [], progress.exercises).has(moduleKey(course.id, moduleId));
                setMark({
                    state: current ? (known ? 'known' : 'passed') : 'none',
                    nextStep: findNextStep(course, progress),
                });
            })
            .catch(() => {
                if (active) setFailed(true);
            });
        return () => {
            active = false;
        };
    }, [course, database, moduleId, plan, progressRevision, saved]);

    async function save(passed: boolean) {
        if (!plan) return;
        const revisions = course.assessmentRevision !== undefined && course.creditRevision !== undefined
            ? {assessmentRevision: course.assessmentRevision, creditRevision: course.creditRevision}
            : undefined;
        await saveModuleCheck(database, course.id, moduleId, plan.exercise, passed, Date.now(), revisions);
        setSaved(value => value + 1);
    }

    function content() {
        if (!plan) return <StateCard icon="search" title={<p>{text.unavailable}</p>}/>;
        if (failed) return <StateCard icon="book" role="alert" title={<p>{text.loadError}</p>}/>;
        if (!mark || !questions) return <LoadingState label={text.loading}/>;
        if (mark.state === 'none') {
            return <Questions course={course} questions={questions} onPassed={() => save(true)}/>;
        }
        const remove = <Button onClick={() => void save(false).catch(() => setFailed(true))}>{text.remove}</Button>;
        if (mark.state === 'passed') {
            return (
                <StateCard icon="code" title={<h2>{text.exerciseTitle}</h2>}>
                    <p>{text.exercise}</p>
                    <a className="button-primary" href={exercisePath(plan.exercise)}>
                        {text.solve(plan.exercise.title)}
                    </a>
                    {remove}
                </StateCard>
            );
        }
        return (
            <>
                <StateCard icon="check" title={<h2>{text.knownTitle}</h2>}>
                    <p>{text.known}</p>
                    {course.assessmentRevision !== undefined && <a href="/learn#course-tracks-title">{messages.courseCatalog.direction.back}</a>}
                    {remove}
                </StateCard>
                {mark.nextStep && <NextStepCard step={mark.nextStep}/>}
            </>
        );
    }

    return (
        <Page
            className="review-page"
            crumbs={[{label: course.title, href: '/learn/' + course.id}, {label: text.title}]}
        >
            <PageHeader
                character={courseGuide(course.id) ?? 'iona'}
                title={text.title}
                description={module ? text.description(module.title) : undefined}
            />
            {content()}
        </Page>
    );
}