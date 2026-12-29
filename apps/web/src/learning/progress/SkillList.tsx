import {useEffect, useState} from 'react';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import {Icon} from '../../components/Icon';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {messages} from '../../locales/index.ts';
import {findActiveCourse, findNextStep, loadNextStepProgress, type NextStep} from '../journey/next-step';
import type {CourseManifest} from '../content/preview-content';
import {findSkills, type Skill} from './skills';
import {fetchCourse} from '../journey/useNextStep';

type SkillState = {status: 'loading' | 'error'} | {status: 'ready'; skills: Skill[]; step: NextStep | null};

async function fetchCourses() {
    const response = await fetch('/api/v1/courses');
    if (!response.ok) throw new Error('Course catalog request failed.');
    const {courses} = (await response.json()) as CourseManifest;
    return Promise.all(
        courses.filter(course => course.availability !== 'in-preparation').map(course => fetchCourse(course.id)),
    );
}

/** "Now you can": skills of completed lessons, or the next step while there are none. */
export function SkillList() {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const [state, setState] = useState<SkillState>({status: 'loading'});

    useEffect(() => {
        let active = true;
        void Promise.all([fetchCourses(), loadNextStepProgress(database)])
            .then(([courses, progress]): SkillState => {
                const course = findActiveCourse(courses, progress);
                return {
                    status: 'ready',
                    skills: findSkills(courses, progress.lessons),
                    step: course ? findNextStep(course, progress) : null,
                };
            })
            .catch((): SkillState => ({status: 'error'}))
            .then(next => {
                if (active) setState(next);
            });
        return () => {
            active = false;
        };
    }, [database, progressRevision]);

    return (
        <section aria-labelledby="progress-skills-title">
            <h2 id="progress-skills-title">{messages.progress.skills}</h2>
            {state.status !== 'ready' ? (
                <p role={state.status === 'error' ? 'alert' : 'status'}>
                    {state.status === 'error' ? messages.progress.skillsError : messages.progress.skillsLoading}
                </p>
            ) : state.skills.length > 0 ? (
                <ul className="row-list">
                    {state.skills.map(skill => (
                        <li key={skill.lessonId}>
                            <span className="row-marker done" aria-hidden="true">
                                <Icon name="check" size={16} />
                            </span>
                            <a href={skill.href} title={skill.lessonTitle}>
                                {skill.text}
                            </a>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="card progress-skills-empty">
                    <p>{messages.progress.skillsEmpty}</p>
                    {state.step && (
                        <a className="button-primary" href={state.step.href}>
                            {messages.progress.skillsNext(state.step.title)}
                            <Icon name="arrow" size={18} />
                        </a>
                    )}
                </div>
            )}
        </section>
    );
}
