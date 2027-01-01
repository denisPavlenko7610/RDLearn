import type {ExerciseProgress} from '../../infrastructure/progress/database';
import type {CoursePackage, ExerciseLanguage, StorySpeaker} from '../content/preview-content';

export interface HeroProgram {
    id: string;
    title: string;
    languages: ExerciseLanguage[];
}

export interface HeroProgramsBySpeaker {
    speaker: StorySpeaker;
    programs: HeroProgram[];
}

interface HeroProgramRecord {
    title: string;
    languages: Set<ExerciseLanguage>;
}

export function buildHeroPrograms(
    courses: readonly CoursePackage[],
    progress: readonly ExerciseProgress[],
    storyEnabled: boolean,
): HeroProgramsBySpeaker[] {
    if (!storyEnabled) return [];

    const progressByExercise = new Map(progress.map(record => [record.exerciseId, record]));
    const programsBySpeaker = new Map<StorySpeaker, Map<string, HeroProgramRecord>>();

    for (const course of courses) {
        for (const module of course.modules) {
            for (const lesson of module.lessons) {
                for (const exercise of lesson.exercises) {
                    if (!exercise.requestedBy || !exercise.programId) continue;
                    const saved = progressByExercise.get(exercise.id);
                    const completedRevision = saved?.completedRevision ?? saved?.contentRevision;
                    if (
                        !saved ||
                        saved.completedAt === undefined ||
                        saved.completionSource !== 'checked' ||
                        completedRevision !== exercise.revision
                    ) {
                        continue;
                    }

                    let programs = programsBySpeaker.get(exercise.requestedBy);
                    if (!programs) {
                        programs = new Map();
                        programsBySpeaker.set(exercise.requestedBy, programs);
                    }
                    let program = programs.get(exercise.programId);
                    if (!program) {
                        program = {title: exercise.title, languages: new Set()};
                        programs.set(exercise.programId, program);
                    }
                    program.languages.add(exercise.language);
                }
            }
        }
    }

    return [...programsBySpeaker].map(([speaker, programs]) => ({
        speaker,
        programs: [...programs].map(([id, program]) => ({
            id,
            title: program.title,
            languages: [...program.languages].sort(),
        })),
    }));
}
