import {useEffect, useState} from 'react';
import {Page, PageHeader} from '../components/Page';
import {messages} from '../locales/index.ts';
import {editorFontSizes, readEditorFontSize, saveEditorFontSize, type EditorFontSize} from './editor-font-size';
import {looks} from '../look';
import {useLook} from '../use-look';
import {useTheme} from '../use-theme';
import {readStoryEnabled, saveStoryEnabled} from './story-mode';
import './settings-page.css';

export function SettingsPage() {
    const [look, setLook] = useLook();
    const [theme, setTheme] = useTheme();
    const [fontSize, setFontSize] = useState(readEditorFontSize);
    const [storyEnabled, setStoryEnabled] = useState(true);

    useEffect(() => {
        setStoryEnabled(readStoryEnabled());
    }, []);

    function selectFontSize(nextFontSize: EditorFontSize) {
        setFontSize(nextFontSize);
        saveEditorFontSize(nextFontSize);
    }

    function selectStoryEnabled(enabled: boolean) {
        setStoryEnabled(enabled);
        saveStoryEnabled(enabled);
    }

    return (
        <Page className="settings-page" crumbs={[{label: messages.settings.title}]}>
            <PageHeader
                eyebrow={messages.settings.eyebrow}
                title={messages.settings.title}
                description={messages.settings.description}
            />

            <section className="card settings-section" aria-labelledby="settings-look-title">
                <h2 id="settings-look-title">{messages.settings.look}</h2>
                <div className="settings-options settings-looks">
                    {looks.map(option => (
                        <label key={option}>
                            <span className={'look-preview look-preview-' + option} aria-hidden="true" />
                            <input
                                type="radio"
                                name="look"
                                value={option}
                                checked={look === option}
                                onChange={() => setLook(option)}
                            />
                            {messages.settings.looks[option]}
                        </label>
                    ))}
                </div>
            </section>

            <section className="card settings-section" aria-labelledby="settings-theme-title">
                <h2 id="settings-theme-title">{messages.settings.theme}</h2>
                <div className="settings-options">
                    <label>
                        <input
                            type="radio"
                            name="theme"
                            value="dark"
                            checked={theme === 'dark'}
                            onChange={() => setTheme('dark')}
                        />
                        {messages.settings.dark}
                    </label>
                    <label>
                        <input
                            type="radio"
                            name="theme"
                            value="light"
                            checked={theme === 'light'}
                            onChange={() => setTheme('light')}
                        />
                        {messages.settings.light}
                    </label>
                </div>
            </section>

            <section className="card settings-section" aria-labelledby="settings-font-title">
                <h2 id="settings-font-title">{messages.settings.editorFontSize}</h2>
                <div className="settings-options">
                    {editorFontSizes.map(size => (
                        <label key={size}>
                            <input
                                type="radio"
                                name="editor-font-size"
                                value={size}
                                checked={fontSize === size}
                                onChange={() => selectFontSize(size)}
                            />
                            {size} px
                        </label>
                    ))}
                </div>
            </section>

            <section className="card settings-section" aria-labelledby="settings-story-title">
                <h2 id="settings-story-title">{messages.settings.story}</h2>
                <div className="settings-options">
                    <label>
                        <input
                            type="checkbox"
                            name="story-mode"
                            checked={storyEnabled}
                            onChange={event => selectStoryEnabled(event.currentTarget.checked)}
                        />
                        {messages.settings.storyEnabled}
                    </label>
                </div>
                <p>{messages.settings.storyDescription}</p>
            </section>

            <section className="card settings-section" aria-labelledby="settings-data-title">
                <h2 id="settings-data-title">{messages.settings.data}</h2>
                <p>{messages.settings.dataDescription}</p>
                <a className="button-secondary" href="/">
                    {messages.settings.manageData}
                </a>
            </section>
        </Page>
    );
}
