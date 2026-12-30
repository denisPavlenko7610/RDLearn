import {LessonCapacity} from './LessonCapacity';
import {LessonDiagram} from './LessonDiagram';
import {LessonLag} from './LessonLag';
import {LessonJoin} from './LessonJoin';
import {LessonMotion} from './LessonMotion';
import {LessonPlane} from './LessonPlane';
import {LessonPrompt} from './LessonPrompt';
import {LessonQuery} from './LessonQuery';
import {LessonTerminal} from './LessonTerminal';
import {LessonSteps} from './LessonSteps';
import {LessonWalk} from './LessonWalk';
import {parseCapacity} from './capacity.ts';
import {parseDiagram} from './diagram.ts';
import type {VisualKind} from './kinds.ts';
import {parseLag} from './lag.ts';
import {parseMotion} from './motions.ts';
import {parsePlane} from './planes.ts';
import {parsePrompt} from './prompt.ts';
import {parseSteps} from './registry.ts';
import {parseTerminal} from './terminal.ts';
import {parseJoin, parseQuery} from './tables.ts';
import {parseWalk} from './walk.ts';

/** Loaded on demand: most lessons have no picture. */
export default function LessonVisual({kind, name, source}: {kind: VisualKind; name: string; source: string}) {
    if (kind === 'diagram') {
        const diagram = parseDiagram(source);
        return diagram && <LessonDiagram diagram={diagram} />;
    }
    if (kind === 'join') {
        const picture = parseJoin(source);
        return picture && <LessonJoin picture={picture} />;
    }
    if (kind === 'query') {
        const picture = parseQuery(source);
        return picture && <LessonQuery picture={picture} />;
    }
    if (kind === 'terminal') {
        const picture = parseTerminal(name, source);
        return picture && <LessonTerminal picture={picture} />;
    }
    if (kind === 'prompt') {
        const picture = parsePrompt(source);
        return picture && <LessonPrompt picture={picture} />;
    }
    if (kind === 'capacity') {
        const picture = parseCapacity(source);
        return picture && <LessonCapacity picture={picture} />;
    }
    if (kind === 'lag') {
        const picture = parseLag(source);
        return picture && <LessonLag picture={picture} />;
    }
    if (kind === 'physics') {
        const picture = parseMotion(name, source);
        return picture && <LessonMotion picture={picture} />;
    }
    if (kind === 'walk') {
        const walk = parseWalk(source);
        return walk && <LessonWalk walk={walk} />;
    }
    if (kind === 'plane') {
        const picture = parsePlane(name, source);
        return picture && <LessonPlane picture={picture} />;
    }
    const steps = parseSteps(name, source);
    return steps && <LessonSteps algorithm={steps.algorithm} texts={steps.texts} />;
}
