import {Icon} from '../../components/Icon';
import {messages} from '../../locales/index.ts';
import {firstLessonPath} from '../content/preview-content';
import {useIntroduction} from '../journey/useIntroduction';
import '../journey/introduction.css';

const text = messages.introduction;

/** The course for newcomers stands apart from subjects and directions. */
export function IntroductionCard() {
    const introduction = useIntroduction();
    if (!introduction) return null;
    const {course, status} = introduction;
    return (
        <section className="card introduction-card" data-status={status} aria-labelledby="introduction-title">
            <div>
                <p className="page-eyebrow">{text.eyebrow}</p>
                <h2 id="introduction-title">{course.title}</h2>
                <p>{course.description}</p>
                <p className="introduction-status">
                    {status !== 'open' && <Icon name="check" size={18} />}
                    {text.statuses[status]}
                </p>
            </div>
            <a className="button-secondary" href={status === 'open' ? firstLessonPath(course) : '/learn/' + course.id}>
                {status === 'open' ? text.open : text.look}
            </a>
        </section>
    );
}
