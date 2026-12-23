import mira from '../assets/anime/mira.webp';
import ren from '../assets/anime/ren.webp';
import {readStoryEnabled} from '../learning/story-mode';
import {useLook} from '../use-look';

const portraits = {
    mira: {src: mira, width: 310, height: 471},
    ren: {src: ren, width: 396, height: 668},
};

export type CharacterName = keyof typeof portraits;

/** Decorative story character. It is absent in the classic look and when the story is turned off. */
export function CharacterArt({name}: {name: CharacterName}) {
    const [look] = useLook();
    if (look === 'classic' || !readStoryEnabled()) return null;
    return <img className={'character-art character-' + name} {...portraits[name]} alt="" loading="lazy" />;
}
