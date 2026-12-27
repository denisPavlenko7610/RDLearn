import {useState} from 'react';
import miraPortrait from '../../assets/characters/mira/mira-happy.webp?inline';
import {messages} from '../../locales/index.ts';
import {drawModuleCompletionCard} from '../module-completion-card';
import './module-completion-card.css';

export function ModuleCompletionCard({
    moduleId,
    moduleTitle,
    skills,
    storyEnabled,
}: {
    moduleId: string;
    moduleTitle: string;
    skills: readonly string[];
    storyEnabled: boolean;
}) {
    const [traineeName, setTraineeName] = useState('');
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    const downloadCard = async () => {
        setBusy(true);
        setFailed(false);
        try {
            let portrait: HTMLImageElement | undefined;
            if (storyEnabled) {
                portrait = new Image();
                portrait.src = miraPortrait;
                await portrait.decode();
            }

            const canvas = document.createElement('canvas');
            drawModuleCompletionCard(canvas, {
                moduleTitle,
                skills,
                completedAt: new Date(),
                traineeName,
                portrait,
                labels: {
                    brand: messages.practice.moduleCompletion.cardArtworkBrand,
                    skillsTitle: messages.practice.moduleCompletion.cardArtworkSkills,
                    completedAt: messages.practice.moduleCompletion.cardArtworkDate,
                    portraitCredit: messages.practice.moduleCompletion.cardArtworkPortraitCredit,
                },
            });
            const blob = await new Promise<Blob>((resolve, reject) => {
                canvas.toBlob(
                    result => (result ? resolve(result) : reject(new Error('PNG creation failed.'))),
                    'image/png',
                );
            });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `rdlearn-${moduleId}.png`;
            link.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch {
            setFailed(true);
        } finally {
            setBusy(false);
        }
    };

    return (
        <section aria-labelledby="module-completion-card-title" className="module-completion-card">
            <h4 id="module-completion-card-title">{messages.practice.moduleCompletion.cardTitle}</h4>
            <label htmlFor="module-card-name">{messages.practice.moduleCompletion.cardName}</label>
            <input
                id="module-card-name"
                maxLength={200}
                onChange={event => setTraineeName(event.currentTarget.value)}
                type="text"
                value={traineeName}
            />
            <button className="button-secondary" disabled={busy} onClick={() => void downloadCard()} type="button">
                {busy
                    ? messages.practice.moduleCompletion.cardCreating
                    : messages.practice.moduleCompletion.cardDownload}
            </button>
            {failed && <p role="alert">{messages.practice.moduleCompletion.cardError}</p>}
        </section>
    );
}
