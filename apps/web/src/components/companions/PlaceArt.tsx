import {drawings, type DrawingId} from './drawings.ts';
import './place-art.css';

/** Decorative: whatever the drawing shows is also said in text. */
export function PlaceArt({place, lit = false}: {place: DrawingId; lit?: boolean}) {
    return (
        <svg
            className="place-art"
            data-lit={lit || undefined}
            viewBox="0 0 120 84"
            aria-hidden="true"
            focusable="false"
        >
            <path className="place-line" d="M4 76h112" />
            {drawings[place].map(([shape, path], index) => (
                <path className={'place-' + shape} d={path} key={index} />
            ))}
        </svg>
    );
}
