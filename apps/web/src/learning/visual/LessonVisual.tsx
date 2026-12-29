import {LessonDiagram} from './LessonDiagram';
import {LessonSteps} from './LessonSteps';
import {parseDiagram} from './diagram.ts';
import {parseSteps} from './registry.ts';

/** Loaded on demand: most lessons have no picture. */
export default function LessonVisual({kind, name, source}: {kind: 'steps' | 'diagram'; name: string; source: string}) {
    if (kind === 'diagram') {
        const diagram = parseDiagram(source);
        return diagram && <LessonDiagram diagram={diagram} />;
    }
    const steps = parseSteps(name, source);
    return steps && <LessonSteps algorithm={steps.algorithm} texts={steps.texts} />;
}
