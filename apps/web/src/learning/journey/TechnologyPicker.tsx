import {messages} from '../../locales/index.ts';
import {technologies, technologiesOf, technologyGroups, type TechnologyId} from '../technologies.ts';
import './technology-picker.css';

/** Frameworks and platforms: any number of them, so checkboxes instead of the single language. */
export function TechnologyPicker({known, onChange}: {known: string[]; onChange: (known: string[]) => void}) {
    const text = messages.start.technologies;

    function toggle(id: TechnologyId) {
        onChange(known.includes(id) ? known.filter(item => item !== id) : [...known, id]);
    }

    return (
        <fieldset className="known-question technology-picker">
            <legend>{text.question}</legend>
            <p className="known-hint">{text.hint}</p>
            {technologyGroups.map(group => (
                <div className="technology-group" role="group" aria-label={text.groups[group]} key={group}>
                    <p aria-hidden="true">{text.groups[group]}</p>
                    <div>
                        {technologiesOf(group).map(id => (
                            <label key={id}>
                                <input type="checkbox" checked={known.includes(id)} onChange={() => toggle(id)} />
                                {technologies[id].name}
                            </label>
                        ))}
                    </div>
                </div>
            ))}
        </fieldset>
    );
}
