import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {CharacterArt} from '../../components/companions/CharacterArt';
import {messages} from '../../locales/index.ts';
import type {ProgressDatabase} from '../../infrastructure/progress/database';
import {ModuleCompletionRepository} from '../../infrastructure/progress/module-completion-repository';
import type {CompletionSceneEntry} from '../../learning/content/preview-content';
import './module-completion-scene.css';

export function ModuleCompletionScene({
    moduleId,
    moduleTitle,
    scene,
    database,
}: {
    moduleId: string;
    moduleTitle: string;
    scene: CompletionSceneEntry[];
    database: ProgressDatabase;
}) {
    const [index, setIndex] = useState(0);
    const [isOpen, setIsOpen] = useState(true);
    const [nextTraineeMessage, setNextTraineeMessage] = useState('');
    const editedMessage = useRef(false);
    const continueButton = useRef<HTMLButtonElement>(null);
    const returnFocus = useRef<HTMLElement | null>(null);
    const repository = useMemo(() => new ModuleCompletionRepository(database), [database]);
    const current: CompletionSceneEntry | undefined = scene[index];

    const closeScene = useCallback(() => setIsOpen(false), []);

    useLayoutEffect(() => {
        if (!isOpen) {
            returnFocus.current?.focus({preventScroll: true});
            return;
        }

        returnFocus.current = document.getElementById('practice-output');
        continueButton.current?.focus({preventScroll: true});

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                closeScene();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [closeScene, isOpen]);

    useEffect(() => {
        let mounted = true;
        void repository
            .readNextTraineeMessage()
            .then(message => {
                if (mounted && !editedMessage.current) setNextTraineeMessage(message);
            })
            .catch(console.error);
        return () => {
            mounted = false;
        };
    }, [repository]);

    if (!isOpen || !current) return null;

    const isFinalTraineePrompt = moduleId === 'recovery' && index === scene.length - 1;

    return (
        <dialog className="module-scene-dialog" open aria-labelledby="module-scene-title">
            <h3 id="module-scene-title">{messages.practice.moduleCompletion.sceneTitle(moduleTitle)}</h3>
            <div className="module-scene-entry" aria-live="polite" aria-atomic="true">
                {'action' in current ? (
                    <p className="module-scene-action">{current.action}</p>
                ) : (
                    <div className="module-scene-line">
                        <CharacterArt name={current.speaker} mood={current.mood} />
                        <p>
                            <strong>{messages.companions.crew[current.speaker].name}</strong>
                            <br />
                            {current.text}
                        </p>
                    </div>
                )}
            </div>
            {isFinalTraineePrompt && (
                <div className="module-scene-message">
                    <label htmlFor="next-trainee-message">{messages.practice.moduleCompletion.nextTraineePrompt}</label>
                    <input
                        id="next-trainee-message"
                        type="text"
                        maxLength={200}
                        value={nextTraineeMessage}
                        onChange={event => {
                            const message = event.currentTarget.value.slice(0, 200);
                            editedMessage.current = true;
                            setNextTraineeMessage(message);
                            void repository.saveNextTraineeMessage(message).catch(console.error);
                        }}
                    />
                    {nextTraineeMessage && <p className="module-scene-learner-line">{nextTraineeMessage}</p>}
                </div>
            )}
            <div className="module-scene-actions">
                <button
                    ref={continueButton}
                    className="button-primary"
                    type="button"
                    onClick={() => (index < scene.length - 1 ? setIndex(index + 1) : closeScene())}
                >
                    {messages.practice.moduleCompletion.sceneNext}
                </button>
                <button className="button-secondary" type="button" onClick={closeScene}>
                    {messages.practice.moduleCompletion.sceneSkip}
                </button>
            </div>
        </dialog>
    );
}
