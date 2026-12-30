import type {PyodideInterface} from 'pyodide';
import type {PackageGroup} from './groups.ts';

export type LoadArchive = (group: PackageGroup) => Promise<Uint8Array>;

/** Puts archives with packages into Python, each one once. A failed download may be repeated. */
export function createArchives(pyodide: PyodideInterface, load: LoadArchive) {
    const folder = pyodide.runPython('import site; site.getsitepackages()[0]') as string;
    const loading = new Map<PackageGroup, Promise<void>>();
    return {
        /** Where the packages live. */
        folder,
        add(group: PackageGroup): Promise<void> {
            const known = loading.get(group);
            if (known) return known;
            const ready = load(group).then(archive => {
                pyodide.unpackArchive(archive, 'zip', {extractDir: folder});
                pyodide.runPython('import importlib; importlib.invalidate_caches()');
            });
            loading.set(group, ready);
            ready.catch(() => loading.delete(group));
            return ready;
        },
    };
}
