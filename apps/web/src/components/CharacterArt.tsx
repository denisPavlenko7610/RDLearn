import mira from '../assets/anime/mira.webp';
import ren from '../assets/anime/ren.webp';
import type {CompanionMood, CompanionName} from '../learning/companion-talk';
import {readStoryEnabled} from '../learning/story-mode';
import {useLook} from '../use-look';

const portraits = import.meta.glob<string>('../assets/anime/crew/*.webp', {
    eager: true,
    import: 'default',
    query: '?url',
});

function getPortrait(name: CompanionName, mood: CompanionMood) {
    return {src: portraits[`../assets/anime/crew/${name}-${mood}.webp`], width: 360, height: 360};
}

/** Larger drawings for page banners. The other characters use their portraits there. */
const banners: Partial<Record<CompanionName, {src: string; width: number; height: number}>> = {
    mira: {src: mira, width: 310, height: 471},
    ren: {src: ren, width: 396, height: 668},
};

/** Characters are absent in the classic look and when the story is turned off. */
export function useCharactersVisible(): boolean {
    const [look] = useLook();
    return look !== 'classic' && readStoryEnabled();
}

/** Decorative story character. A mood selects one of the portraits instead of the banner drawing. */
export function CharacterArt({name, mood}: {name: CompanionName; mood?: CompanionMood}) {
    if (!useCharactersVisible()) return null;
    const image = (mood === undefined && banners[name]) || getPortrait(name, mood ?? 'happy');
    return <img className={'character-art character-' + name} {...image} alt="" loading="lazy" />;
}
