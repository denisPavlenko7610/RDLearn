import {useState} from 'react';
import {applyByteSkin, byteSkins, readByteSkin, saveByteSkin, type ByteSkin} from '../../appearance/byte-skin';
import {ByteDragon} from '../../components/companions/ByteDragon';
import {messages} from '../../locales/index.ts';

export function ByteSettings() {
    const [skin, setSkin] = useState(readByteSkin);

    function select(next: ByteSkin) {
        applyByteSkin(next);
        saveByteSkin(next);
        setSkin(next);
    }

    return (
        <section className="card settings-section" aria-labelledby="settings-byte-title">
            <h2 id="settings-byte-title">{messages.settings.byte.title}</h2>
            <div className="settings-options settings-bytes">
                {byteSkins.map(option => (
                    <label key={option}>
                        <ByteDragon className={'byte-skin-' + option} />
                        <input
                            type="radio"
                            name="byte-skin"
                            value={option}
                            checked={skin === option}
                            onChange={() => select(option)}
                        />
                        {messages.settings.byte.skins[option]}
                    </label>
                ))}
            </div>
        </section>
    );
}
