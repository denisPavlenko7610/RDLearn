import {CharacterArt} from '../../components/companions/CharacterArt';
import {messages} from '../../locales/index.ts';
import type {StoryLine} from '../../learning/content/preview-content';

export function StoryAfter({line}: {line: StoryLine}) {
    return (
        <div className="story-after">
            <CharacterArt name={line.speaker} mood={line.mood} />
            <p>
                <strong>
                    {messages.companions.crew[line.speaker].name}
                </strong>
                <br />
                {line.text}
            </p>
        </div>
    );
}
