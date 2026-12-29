import type {ShellState} from '../computer.ts';
import {findBase, fullName, listBases} from './catalog.ts';
import {daemonFail, shortId} from './container.ts';
import type {Image} from './model.ts';

/** An image by its name or by the start of its number. */
export function findImage(state: ShellState, name: string): Image | undefined {
    const {images} = state.docker;
    const found = images.get(fullName(name));
    if (found) return found;
    return /^[0-9a-f]{4,}$/.test(name) ? [...images.values()].find(({id}) => id.startsWith(name)) : undefined;
}

/** Downloads an image unless it is here; `refuse` tells why it cannot. */
export function takeImage(state: ShellState, name: string, refuse: (reason: string) => never): Image {
    const {images, registry} = state.docker;
    const full = fullName(name);
    const own = findImage(state, name);
    if (own) return own;
    const image = registry.get(full) ?? findBase(full);
    if (image) {
        images.set(full, image);
        return image;
    }
    const repository = full.slice(0, full.lastIndexOf(':'));
    return listBases().some(item => item.startsWith(`${repository}:`)) ||
        [...registry.keys()].some(item => item.startsWith(`${repository}:`))
        ? refuse(`manifest for ${full} not found: manifest unknown`)
        : refuse(`pull access denied for ${repository}, repository does not exist or may require 'docker login'`);
}

export const pullImage = (state: ShellState, name: string) => takeImage(state, name, reason => daemonFail(reason));

/** Gives an image a name; the image that had it stays without one. */
export function nameImage(state: ShellState, name: string, image: Image) {
    const {images} = state.docker;
    const full = fullName(name);
    const before = images.get(full);
    images.delete(`<none>:${image.id}`);
    images.set(full, image);
    if (before && before.id !== image.id && ![...images.values()].includes(before))
        images.set(`<none>:${before.id}`, before);
}

export const pullLines = (name: string, image: Image) => {
    const full = fullName(name);
    return `${full.slice(full.lastIndexOf(':') + 1)}: Pulling from ${full.includes('/') ? full.slice(0, full.lastIndexOf(':')) : `library/${full.split(':')[0]}`}\nDigest: sha256:${shortId(image.id)}\nStatus: Downloaded newer image for ${full}\n`;
};
