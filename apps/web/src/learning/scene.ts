/**
 * The sky moves from midnight to sunrise along the modules of C# Basic.
 * A module without an entry keeps the sky of the theme; the pictures are chosen in look.css.
 */
const moduleScenes: Readonly<Record<string, string>> = {
    control: 'ocean',
    data: 'dusk',
    objects: 'ember',
    recovery: 'sunrise',
};

export function sceneOfModule(moduleId: string | undefined): string | undefined {
    return moduleId === undefined ? undefined : moduleScenes[moduleId];
}

/** The module the learner is in: the one with the next step, else the first one left, else the last one. */
export function currentModuleId(districts: readonly {id: string; state: string}[]): string | undefined {
    const ready = districts.filter(district => district.state !== 'soon');
    const current =
        ready.find(district => district.state === 'now') ??
        ready.find(district => district.state === 'ahead') ??
        ready.at(-1);
    return current?.id;
}
