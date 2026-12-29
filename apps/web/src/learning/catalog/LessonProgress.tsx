import {messages} from '../../locales/index.ts';
import './direction-card.css';

/** Finished lessons as a bar and as a number. Hidden until the progress is read. */
export function LessonProgress({
    lessonIds,
    completed,
}: {
    lessonIds: readonly string[];
    completed?: ReadonlySet<string>;
}) {
    if (!completed || lessonIds.length === 0) return null;
    const unique = new Set(lessonIds);
    const done = [...unique].filter(id => completed.has(id)).length;
    const label = messages.courseCatalog.trackProgress(done, unique.size);
    return (
        <>
            <progress className="direction-bar" aria-label={label} max={unique.size} value={done} />
            <p className="direction-facts">{label}</p>
        </>
    );
}
