import {placeDrawings} from './place-drawings.ts';
import {signDrawings} from './sign-drawings.ts';

export const drawings = {...placeDrawings, ...signDrawings};

export type DrawingId = keyof typeof drawings;
