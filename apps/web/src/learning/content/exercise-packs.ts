/**
 * Cloudflare Pages takes 20 000 files, so the published site keeps several exercises in one file. The number of files comes
 * in `<meta name="exercise-packs">`; without it the server answers for every exercise. See tools/deployment/static-site.mjs.
 */
export const packsMetaName = 'exercise-packs';

/** The same exercise is always in the same pack, so nobody needs a list of them. */
export function findPack(exerciseId: string, packs: number): number {
    let hash = 0;
    for (const letter of exerciseId) hash = (hash * 31 + letter.codePointAt(0)!) % 4_294_967_291;
    return hash % packs;
}

export function findExercisePack(exerciseId: string): {url: string; key: string} | undefined {
    const packs = Number(document.querySelector<HTMLMetaElement>(`meta[name="${packsMetaName}"]`)?.content);
    return packs ? {url: `/content/exercises/${findPack(exerciseId, packs)}.json`, key: exerciseId} : undefined;
}
