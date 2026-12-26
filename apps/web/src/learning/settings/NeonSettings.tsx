import {useState} from 'react';
import {messages} from '../../locales/index.ts';
import {applyNeon, neonOptions, neonSettings, readNeon, saveNeon, type NeonChoice, type NeonSetting} from '../../appearance/neon';

function readChoice(): NeonChoice {
    return {color: readNeon('color'), city: readNeon('city'), panels: readNeon('panels')};
}

export function NeonSettings() {
    const [choice, setChoice] = useState(readChoice);

    function select<K extends NeonSetting>(setting: K, value: NeonChoice[K]) {
        applyNeon(setting, value);
        saveNeon(setting, value);
        setChoice(current => ({...current, [setting]: value}));
    }

    return neonSettings.map(setting => {
        const text = messages.settings.neon[setting];
        const labels: Record<string, string> = text.options;
        return (
            <section key={setting} className="card settings-section" aria-labelledby={`settings-neon-${setting}`}>
                <h2 id={`settings-neon-${setting}`}>{text.title}</h2>
                <div className="settings-options">
                    {neonOptions[setting].map(option => (
                        <label key={option}>
                            {setting === 'color' && (
                                <span className={'neon-swatch neon-swatch-' + option} aria-hidden="true" />
                            )}
                            <input
                                type="radio"
                                name={`neon-${setting}`}
                                value={option}
                                checked={choice[setting] === option}
                                onChange={() => select(setting, option)}
                            />
                            {labels[option]}
                        </label>
                    ))}
                </div>
            </section>
        );
    });
}
