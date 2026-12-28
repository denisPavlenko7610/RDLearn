import {useState} from 'react';
import {exercisePath, type CoursePackage} from '../content/preview-content';
import {messages} from '../../locales/index.ts';
import './course-city.css';

const cityBlocks = [
    {name: 'bakery', height: '8rem'},
    {name: 'gateTower', height: '10rem'},
    {name: 'archive', height: '9rem'},
    {name: 'workshop', height: '11rem'},
    {name: 'controlRoom', height: '12rem'},
] as const;

const exerciseId = (number: number) => `cs-ex-${String(number).padStart(3, '0')}`;

export function CourseCity({course, completed}: { course: CoursePackage; completed: ReadonlySet<string> }) {
    const [selection, setSelection] = useState<string>();
    const exercises = new Map(
        course.modules.flatMap(module =>
            module.lessons.flatMap(lesson =>
                lesson.exercises.filter(task => !task.optional).map(task => [task.id, task] as const),
            ),
        ),
    );
    const selected = selection && exercises.get(selection);
    const litCount = [...exercises.keys()].filter(id => completed.has(id)).length;

    function place(number: number, name: string, marker: string) {
        const id = exerciseId(number);
        const exercise = exercises.get(id);
        if (!exercise) return null;
        const lit = completed.has(id);
        return (
            <li key={id}>
                <button
                    type="button"
                    className="course-city-place"
                    data-lit={lit}
                    aria-pressed={selection === id}
                    aria-label={messages.course.city.placeLabel(name, lit, exercise.title)}
                    onClick={() => setSelection(id)}
                >
                    {marker}
                </button>
            </li>
        );
    }

    return (
        <section className="card course-city" aria-labelledby="course-city-title">
            <h2 id="course-city-title">{messages.course.city.title}</h2>
            <p>{messages.course.city.progress(litCount, exercises.size)}</p>
            <div className="course-city-skyline">
                {cityBlocks.map(({name: block, height}, blockIndex) => {
                    const name = messages.course.city.blocks[block];
                    return (
                        <div key={block} className="course-city-block" style={{minBlockSize: height}}>
                            <h3>{name}</h3>
                            <ul aria-label={name}>
                                {Array.from({length: 8}, (_, index) =>
                                    place(
                                        blockIndex * 8 + index + 1,
                                        messages.course.city.window(name, index + 1),
                                        String(index + 1),
                                    ),
                                )}
                            </ul>
                        </div>
                    );
                })}
            </div>
            <ul className="course-city-landmarks" aria-label={messages.course.city.otherPlaces}>
                {messages.course.city.landmarks.map((name, index) => place(41 + index, name, name))}
            </ul>
            <div className="course-city-detail" aria-live="polite">
                {selected && (
                    <p>
                        {completed.has(selected.id)
                            ? messages.course.city.completed
                            : messages.course.city.pending}{' '}
                        <a href={exercisePath(selected)}>«{selected.title}»</a>.
                    </p>
                )}
            </div>
        </section>
    );
}