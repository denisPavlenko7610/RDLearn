import {useEffect, useState} from 'react';
import {analyticsConfig, readAnalyticsEnabled, saveAnalyticsEnabled} from '../../infrastructure/analytics/analytics';
import {visitsCounted} from '../../infrastructure/analytics/visits';
import {Page, PageHeader} from '../../components/Page';
import {Button} from '../../components/ui';
import {useCloudAccount} from '../../infrastructure/cloud/cloud-provider';
import {resetProgress} from '../../infrastructure/progress/progress-reset';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {messages} from '../../locales/index.ts';
import {
    editorFontSizes,
    readEditorFontSize,
    saveEditorFontSize,
    type EditorFontSize,
} from '../../practice/editor/editor-font-size';
import {looks} from '../../appearance/look';
import {useLook} from '../../appearance/use-look';
import {useMotionSetting} from '../../appearance/use-motion';
import {readSoundEnabled, saveSoundEnabled} from '../../appearance/sound';
import {useTheme} from '../../appearance/use-theme';
import {ByteSettings} from './ByteSettings';
import {NeonSettings} from './NeonSettings';
import {LanguagePicker} from '../journey/LanguagePicker';
import {useStartAnswers} from '../journey/useStartAnswers';
import {StartRepository, type StartAnswers} from '../../infrastructure/progress/start-repository';
import {getProgressStorageErrorMessage} from '../../infrastructure/progress/storage-error';
import {readWholeLesson, saveWholeLesson} from '../lessons/lesson-view';
import {readStoryEnabled, saveStoryEnabled} from '../story/story-mode';
import './settings-page.css';

export function SettingsPage() {
    const database = useProgressDatabase();
    const cloud = useCloudAccount();
    const startAnswers = useStartAnswers();
    // Shown at once: a radio button must not jump back while the answer is being saved.
    const [languagePick, setLanguagePick] = useState<StartAnswers>();
    const [languageError, setLanguageError] = useState<string | null>(null);
    const [look, setLook] = useLook();
    const [theme, setTheme] = useTheme();
    const [motionEnabled, setMotionEnabled] = useMotionSetting();
    const [soundEnabled, setSoundEnabled] = useState(readSoundEnabled);
    const [fontSize, setFontSize] = useState(readEditorFontSize);
    const [storyEnabled, setStoryEnabled] = useState(true);
    const [wholeLesson, setWholeLesson] = useState(readWholeLesson);
    const [analyticsEnabled, setAnalyticsEnabled] = useState(readAnalyticsEnabled);
    const [resetState, setResetState] = useState<'idle' | 'resetting' | 'done' | 'error'>('idle');

    useEffect(() => {
        setStoryEnabled(readStoryEnabled());
        // Lessons link to one setting; the page renders after the browser has looked for the anchor.
        document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }, []);

    function selectFontSize(nextFontSize: EditorFontSize) {
        setFontSize(nextFontSize);
        saveEditorFontSize(nextFontSize);
    }

    function selectStoryEnabled(enabled: boolean) {
        setStoryEnabled(enabled);
        saveStoryEnabled(enabled);
    }

    function selectWholeLesson(whole: boolean) {
        setWholeLesson(whole);
        saveWholeLesson(whole);
    }

    function selectAnalyticsEnabled(enabled: boolean) {
        setAnalyticsEnabled(enabled);
        saveAnalyticsEnabled(enabled);
    }

    function selectLanguage(change: StartAnswers) {
        setLanguagePick(change);
        setLanguageError(null);
        void new StartRepository(database).save(change).catch(error => {
            setLanguagePick(undefined);
            setLanguageError(getProgressStorageErrorMessage(error, messages.start.saveError));
        });
    }

    function selectSoundEnabled(enabled: boolean) {
        setSoundEnabled(enabled);
        saveSoundEnabled(enabled);
    }

    async function resetLocalProgress() {
        setResetState('resetting');
        try {
            // The cloud copy goes first: otherwise the next sync would bring everything back.
            const signedIn = cloud !== null && cloud.state.name !== null;
            const confirmed = window.confirm(
                signedIn ? messages.storage.resetConfirmationWithCloud : messages.storage.resetConfirmation,
            );
            if (!confirmed) {
                setResetState('idle');
                return;
            }
            if (signedIn) await cloud.account.deleteCopy();
            await resetProgress(database, () => true);
            setResetState('done');
        } catch {
            setResetState('error');
        }
    }

    return (
        <Page className="settings-page" crumbs={[{label: messages.settings.title}]}>
            <PageHeader
                eyebrow={messages.settings.eyebrow}
                title={messages.settings.title}
                description={messages.settings.description}
                character="sam"
            />

            <section className="card settings-section" aria-labelledby="settings-language-title">
                <h2 id="settings-language-title">{messages.settings.language}</h2>
                <LanguagePicker answers={languagePick ?? startAnswers ?? {}} onChange={selectLanguage} />
                <p>{messages.settings.languageDescription}</p>
                {languageError && <p role="alert">{languageError}</p>}
            </section>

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

            {look === 'neon' && <NeonSettings />}

            <ByteSettings />

            <section className="card settings-section" aria-labelledby="settings-motion-title">
                <h2 id="settings-motion-title">{messages.settings.motion}</h2>
                <div className="settings-options">
                    <label>
                        <input
                            type="checkbox"
                            name="motion"
                            checked={motionEnabled}
                            onChange={event => setMotionEnabled(event.currentTarget.checked)}
                        />
                        {messages.settings.motionEnabled}
                    </label>
                </div>
                <p>{messages.settings.motionDescription}</p>
            </section>

            <section className="card settings-section" aria-labelledby="settings-sound-title">
                <h2 id="settings-sound-title">{messages.settings.sound}</h2>
                <div className="settings-options">
                    <label>
                        <input
                            type="checkbox"
                            name="sound"
                            checked={soundEnabled}
                            onChange={event => selectSoundEnabled(event.currentTarget.checked)}
                        />
                        {messages.settings.soundEnabled}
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

            <section className="card settings-section" aria-labelledby="settings-lesson-title">
                <h2 id="settings-lesson-title">{messages.settings.lesson}</h2>
                <div className="settings-options">
                    <label>
                        <input
                            type="checkbox"
                            name="whole-lesson"
                            checked={wholeLesson}
                            onChange={event => selectWholeLesson(event.currentTarget.checked)}
                        />
                        {messages.settings.wholeLesson}
                    </label>
                </div>
                <p>{messages.settings.lessonDescription}</p>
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

            <section className="card settings-section" aria-labelledby="settings-start-title">
                <h2 id="settings-start-title">{messages.settings.start}</h2>
                <a className="button-secondary" href="/start">
                    {messages.start.reopen}
                </a>
            </section>

            {(analyticsConfig || visitsCounted) && (
                <section className="card settings-section" aria-labelledby="settings-analytics-title">
                    <h2 id="settings-analytics-title">{messages.settings.analytics}</h2>
                    <div className="settings-options">
                        <label>
                            <input
                                type="checkbox"
                                name="analytics"
                                checked={analyticsEnabled}
                                onChange={event => selectAnalyticsEnabled(event.currentTarget.checked)}
                            />
                            {messages.settings.analyticsEnabled}
                        </label>
                    </div>
                    <p>
                        {analyticsConfig ? messages.settings.analyticsDescription : messages.settings.visitsDescription}{' '}
                        <a href="/privacy">{messages.settings.analyticsLink}</a>
                    </p>
                </section>
            )}

            <section className="card settings-section" aria-labelledby="settings-data-title">
                <h2 id="settings-data-title">{messages.settings.data}</h2>
                <p>{messages.settings.dataDescription}</p>
                <Button variant="stop" disabled={resetState === 'resetting'} onClick={() => void resetLocalProgress()}>
                    {resetState === 'resetting' ? messages.home.resetting : messages.home.reset}
                </Button>
                {resetState === 'done' && <p role="status">{messages.home.resetDone}</p>}
                {resetState === 'error' && <p role="alert">{messages.home.resetError}</p>}
            </section>
        </Page>
    );
}
