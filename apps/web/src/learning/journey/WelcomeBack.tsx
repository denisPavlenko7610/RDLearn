import {useEffect, useState} from 'react';
import {messages} from '../../locales/index.ts';
import {LessonQuiz} from '../lessons/activities/LessonQuiz';
import {InlineText} from '../lessons/LessonStepFrame';
import type {LessonPreview} from '../content/preview-content';
import {getLessonRecall, type LessonRecall, type ReturnVisit} from './return-visit';
import {readStoryEnabled} from '../story/story-mode';
import '../lessons/lesson-page.css';

/** `withQuestion` is off when the next step already offers a review. */
export function WelcomeBack({visit, withQuestion}: {visit: ReturnVisit; withQuestion: boolean}) {
    const [recall, setRecall] = useState<LessonRecall>({});
    const [storyEnabled] = useState(readStoryEnabled);

    useEffect(() => {
        let active = true;
        void fetch(`/api/v1/lessons/${visit.courseId}/${visit.slug}`)
            .then(async response => {
                if (!response.ok) return;
                const lesson = (await response.json()) as LessonPreview;
                if (active) setRecall(getLessonRecall(lesson.markdown));
            })
            // The greeting and the link to the lesson are enough without its text.
            .catch(() => {});
        return () => {
            active = false;
        };
    }, [visit.courseId, visit.slug]);

    return (
        <section className="card home-return" aria-labelledby="home-return-title">
            <h2 id="home-return-title">{messages.home.welcomeBack.title}</h2>
            {storyEnabled && <p>{messages.home.welcomeBack.line}</p>}
            <p>
                {messages.home.welcomeBack.lastLesson} <a href={visit.href}>{visit.title}</a>
            </p>
            {recall.skill && (
                <p>
                    {messages.home.welcomeBack.skill} <InlineText>{recall.skill}</InlineText>
                </p>
            )}
            {withQuestion &&
                (recall.quiz ? <LessonQuiz quiz={recall.quiz} /> : <p>{messages.home.welcomeBack.question}</p>)}
        </section>
    );
}
