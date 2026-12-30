import {useState} from 'react';
import type {RunnerPicture} from '../../../../../packages/runner-protocol/protocol.ts';
import {messages} from '../../locales';
import './program-pictures.css';

/** Charts that a program has drawn. Their text is small on a phone, so a press shows them in full size. */
export function ProgramPictures({pictures = []}: {pictures?: RunnerPicture[]}) {
    const [large, setLarge] = useState<number>();
    return pictures.map(({data, title}, index) => (
        <button
            key={index}
            type="button"
            className="program-picture"
            aria-pressed={large === index}
            title={messages.practice.pictureSize}
            onClick={() => setLarge(large === index ? undefined : index)}
        >
            <img src={`data:image/png;base64,${data}`} alt={messages.practice.pictureTitle(title)} />
        </button>
    ));
}
