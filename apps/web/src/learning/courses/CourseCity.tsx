import {useState} from 'react';
import {exercisePath, type CoursePackage} from '../content/preview-content';
import './course-city.css';

const cityBlocks = [
    {name: 'Пекарня', height: '8rem'},
    {name: 'Шлюзовая башня', height: '10rem'},
    {name: 'Архив', height: '9rem'},
    {name: 'Мастерская', height: '11rem'},
    {name: 'Диспетчерская', height: '12rem'},
];

const landmarks = ['Мост', 'Маяк', 'Площадь', 'Ремонтный ангар', 'Антенна', 'Восточные ворота'];
const exerciseId = (number: number) => `cs-ex-${String(number).padStart(3, '0')}`;

export function CourseCity({course, completed}: { course: CoursePackage; completed: ReadonlySet<string> }) {
    const [selection, setSelection] = useState<string>();
    const exercises = new Map(
        course.modules.flatMap(module => module.lessons.flatMap(lesson => lesson.exercises.map(task => [task.id, task] as const))),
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
                    aria-label={`${name}: ${lit ? 'горит' : 'не горит'}. Задание «${exercise.title}»`}
                    onClick={() => setSelection(id)}
                >
                    {marker}
                </button>
            </li>
        );
    }

    return (
        <section className="card course-city" aria-labelledby="course-city-title">
            <h2 id="course-city-title">Огни «Горизонта»</h2>
            <p>Горит {litCount} из {exercises.size}. Выбери окно или место, чтобы увидеть его задание.</p>
            <div className="course-city-skyline">
                {cityBlocks.map(({name, height}, blockIndex) => (
                    <div key={name} className="course-city-block" style={{minBlockSize: height}}>
                        <h3>{name}</h3>
                        <ul aria-label={name}>
                            {Array.from({length: 8}, (_, index) =>
                                place(blockIndex * 8 + index + 1, `${name}, окно ${index + 1}`, String(index + 1)),
                            )}
                        </ul>
                    </div>
                ))}
            </div>
            <ul className="course-city-landmarks" aria-label="Другие места города">
                {landmarks.map((name, index) => place(41 + index, name, name))}
            </ul>
            <div className="course-city-detail" aria-live="polite">
                {selected && (
                    <p>
                        {completed.has(selected.id) ? 'Этот огонь зажгло задание ' : 'Этот огонь зажжёт задание '}
                        <a href={exercisePath(selected)}>«{selected.title}»</a>.
                    </p>
                )}
            </div>
        </section>
    );
}