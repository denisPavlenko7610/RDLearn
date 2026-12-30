import {useEffect, useRef, useState} from 'react';
import {LoadingState, Page, PageHeader, StateCard} from '../../components/Page';
import {NextStepCard} from '../../components/NextStepCard';
import {Button} from '../../components/ui';
import type {ProgressDatabase} from '../../infrastructure/progress/database';
import {messages} from '../../locales/index.ts';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {LessonAsk} from '../lessons/activities/LessonAsk';
import {LessonFill} from '../lessons/activities/LessonFill';
import {LessonPredict} from '../lessons/activities/LessonPredict';
import {LessonQuiz} from '../lessons/activities/LessonQuiz';
import {findActiveCourse, loadNextStepProgress} from '../journey/next-step';
import {lessonPath, type ContentLink, type CoursePreview, type LessonPreview} from '../content/preview-content';
import {loadDueQuestions, saveReviewAnswer} from './review';
import {readReviewQuestions, type ReviewQuestion} from './review-questions';
import {fetchCourse, useNextStep} from '../journey/useNextStep';
import '../lessons/lesson-page.css';
import './review-page.css';

interface QueuedQuestion {
    question: ReviewQuestion;
    lesson: ContentLink;
}

interface ReviewQueue {
    courseId?: string;
    questions: QueuedQuestion[];
}

type QueueState = {status: 'loading' | 'error'} | {status: 'ready'; queue: ReviewQueue};

async function fetchLesson(courseId: string, slug: string): Promise<LessonPreview | null> {
    const response = await fetch(`/api/v1/lessons/${courseId}/${slug}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('Lesson request failed.');
    return (await response.json()) as LessonPreview;
}

async function loadQueue(database: ProgressDatabase, courses: readonly CoursePreview[]): Promise<ReviewQueue> {
    const published = courses.filter(course => course.availability !== 'in-preparation');
    const [packages, progress] = await Promise.all([
        Promise.all(published.map(course => fetchCourse(course.id))),
        loadNextStepProgress(database),
    ]);
    const course = findActiveCourse(packages, progress);
    if (!course) return {questions: []};

    const due = await loadDueQuestions(database, course);
    const slugs = [...new Set(due.map(({lessonSlug}) => lessonSlug))];
    const lessons = await Promise.all(slugs.map(slug => fetchLesson(course.id, slug)));
    const available = new Map(
        lessons.flatMap(lesson => {
            if (!lesson) return [];
            const link = {title: lesson.title, href: lessonPath(course.id, lesson.slug)};
            return readReviewQuestions(lesson.markdown).map(
                question => [question.id, {question, lesson: link}] as const,
            );
        }),
    );
    return {courseId: course.id, questions: due.flatMap(({id}) => available.get(id) ?? [])};
}

function QuestionStep({question, onAnswer}: {question: ReviewQuestion; onAnswer: (correct: boolean) => void}) {
    if (question.kind === 'quiz') return <LessonQuiz quiz={question.quiz} onAnswer={onAnswer} />;
    if (question.kind === 'predict') return <LessonPredict predict={question.predict} onAnswer={onAnswer} />;
    if (question.kind === 'ask') return <LessonAsk ask={question.ask} onAnswer={onAnswer} />;
    return <LessonFill fill={question.fill} onAnswer={onAnswer} />;
}

function ReviewResult({courseId, title, text}: {courseId?: string; title: string; text: string}) {
    const nextStep = useNextStep(courseId, 'review');
    const heading = useRef<HTMLHeadingElement>(null);
    useEffect(() => heading.current?.focus(), []);
    return (
        <>
            <StateCard
                icon="check"
                title={
                    <h2 ref={heading} tabIndex={-1}>
                        {title}
                    </h2>
                }
            >
                <p>{text}</p>
            </StateCard>
            {nextStep.status === 'ready' && nextStep.step && <NextStepCard step={nextStep.step} />}
        </>
    );
}

function ReviewSession({queue}: {queue: ReviewQueue}) {
    const database = useProgressDatabase();
    const [position, setPosition] = useState(0);
    const [answered, setAnswered] = useState(false);
    const [answeredCount, setAnsweredCount] = useState(0);
    const [saveFailed, setSaveFailed] = useState(false);
    const step = useRef<HTMLDivElement>(null);
    const {questions, courseId} = queue;

    useEffect(() => {
        if (position > 0) step.current?.focus();
    }, [position]);

    if (questions.length === 0) {
        return <ReviewResult courseId={courseId} title={messages.review.emptyTitle} text={messages.review.empty} />;
    }
    if (position === questions.length) {
        return (
            <ReviewResult
                courseId={courseId}
                title={messages.review.doneTitle}
                text={answeredCount > 0 ? messages.review.done : messages.review.skipped}
            />
        );
    }

    const {question, lesson} = questions[position];
    const positionLabel = messages.review.position(position + 1, questions.length);

    function recordFirstAnswer(correct: boolean) {
        // Later tries help to understand the answer, but only the first one shows what was remembered.
        if (answered) return;
        setAnswered(true);
        setAnsweredCount(count => count + 1);
        saveReviewAnswer(database, question.id, correct).catch(() => setSaveFailed(true));
    }

    function goOn() {
        setAnswered(false);
        setSaveFailed(false);
        setPosition(position + 1);
    }

    return (
        <div className="card review-step" ref={step} tabIndex={-1} role="group" aria-label={positionLabel}>
            <p className="review-position">{positionLabel}</p>
            <QuestionStep key={question.id} question={question} onAnswer={recordFirstAnswer} />
            {saveFailed && <p role="alert">{messages.review.saveError}</p>}
            <div className="review-actions">
                {answered ? (
                    <>
                        <Button variant="primary" onClick={goOn}>
                            {position + 1 === questions.length ? messages.review.finish : messages.review.next}
                        </Button>
                        <p>
                            {messages.review.fromLesson} <a href={lesson.href}>«{lesson.title}»</a>
                        </p>
                    </>
                ) : (
                    <Button onClick={goOn}>{messages.review.skipQuestion}</Button>
                )}
            </div>
        </div>
    );
}

export function ReviewPage({courses}: {courses: CoursePreview[]}) {
    const database = useProgressDatabase();
    const [state, setState] = useState<QueueState>({status: 'loading'});
    const [retry, setRetry] = useState(0);

    // The queue is read once: progress that arrives from the cloud must not replace the question on screen.
    useEffect(() => {
        let active = true;
        void loadQueue(database, courses)
            .then((queue): QueueState => ({status: 'ready', queue}))
            .catch((): QueueState => ({status: 'error'}))
            .then(loaded => {
                if (active) setState(loaded);
            });
        return () => {
            active = false;
        };
    }, [courses, database, retry]);

    return (
        <Page className="review-page" crumbs={[{label: messages.review.title}]}>
            <PageHeader character="iona" title={messages.review.title} description={messages.review.description} />
            {state.status === 'ready' ? (
                <ReviewSession queue={state.queue} />
            ) : state.status === 'loading' ? (
                <LoadingState label={messages.review.loading} />
            ) : (
                <StateCard icon="book" role="alert" title={<p>{messages.review.loadError}</p>}>
                    <Button
                        onClick={() => {
                            setState({status: 'loading'});
                            setRetry(value => value + 1);
                        }}
                    >
                        {messages.app.retry}
                    </Button>
                </StateCard>
            )}
        </Page>
    );
}
