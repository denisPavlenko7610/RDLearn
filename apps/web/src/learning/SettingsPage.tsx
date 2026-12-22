import {useEffect, useState} from 'react';
import {messages} from '../locales/index.ts';
import {editorFontSizes, readEditorFontSize, saveEditorFontSize, type EditorFontSize} from './editor-font-size';
import {applyTheme, readTheme, saveTheme, type Theme} from '../theme';
import {readStoryEnabled, saveStoryEnabled} from './story-mode';
import './settings-page.css';

export function SettingsPage() {
    const [theme, setTheme] = useState(readTheme);
    const [fontSize, setFontSize] = useState(readEditorFontSize);
    const [storyEnabled, setStoryEnabled] = useState(true);

    useEffect(() => {
        setStoryEnabled(readStoryEnabled());
    }, []);

    function selectTheme(nextTheme: Theme) {
        setTheme(nextTheme);
        applyTheme(nextTheme);
        saveTheme(nextTheme);
    }

    function selectFontSize(nextFontSize: EditorFontSize) {
        setFontSize(nextFontSize);
        saveEditorFontSize(nextFontSize);
    }

    function selectStoryEnabled(enabled: boolean) {
        setStoryEnabled(enabled);
        saveStoryEnabled(enabled);
    }

    return (
        <main className="settings-page">
            <header className="settings-page-header">
                <div>
                    <p className="settings-page-eyebrow">{messages.settings.eyebrow}</p>
                    <h1>{messages.settings.title}</h1>
                    <p>{messages.settings.description}</p>
                </div>
                <a href="/">{messages.progress.homePage}</a>
            </header>

            <section className="settings-section" aria-labelledby="settings-theme-title">
                <h2 id="settings-theme-title">{messages.settings.theme}</h2>
                <div className="settings-options">
                    <label>
                        <input
                            type="radio"
                            name="theme"
                            value="dark"
                            checked={theme === 'dark'}
                            onChange={() => selectTheme('dark')}
                        />
                        {messages.settings.dark}
                    </label>
                    <label>
                        <input
                            type="radio"
                            name="theme"
                            value="light"
                            checked={theme === 'light'}
                            onChange={() => selectTheme('light')}
                        />
                        {messages.settings.light}
                    </label>
                </div>
            </section>

            <section className="settings-section" aria-labelledby="settings-font-title">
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

            <section className="settings-section" aria-labelledby="settings-language-title">
                <h2 id="settings-language-title">{messages.settings.language}</h2>
                <p>{messages.settings.languageUnavailable}</p>
            </section>

            <section className="settings-section" aria-labelledby="settings-story-title">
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

            <section className="settings-section" aria-labelledby="settings-data-title">
                <h2 id="settings-data-title">{messages.settings.data}</h2>
                <p>{messages.settings.dataDescription}</p>
                <a href="/">{messages.settings.manageData}</a>
            </section>
        </main>
    );
}
