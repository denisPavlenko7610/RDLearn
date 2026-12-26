import {messages} from '../../locales/index.ts';
import type {CodeSnippet} from '../../learning/content/preview-content';
import './snippet-bar.css';

export interface SnippetBarProps {
    snippets: readonly CodeSnippet[];
    disabled: boolean;
    onInsert: (code: string) => void;
}

/** Constructs from finished lessons that no longer have to be typed. */
export function SnippetBar({snippets, disabled, onInsert}: SnippetBarProps) {
    if (snippets.length === 0) return null;
    return (
        <div className="snippet-bar">
            <span id="snippet-bar-title">{messages.practice.snippets}</span>
            <div className="snippet-list" role="group" aria-labelledby="snippet-bar-title">
                {snippets.map(snippet => (
                    <button
                        key={snippet.id}
                        type="button"
                        disabled={disabled}
                        title={messages.practice.insertSnippet}
                        onClick={() => onInsert(snippet.code)}
                    >
                        {snippet.title}
                    </button>
                ))}
            </div>
        </div>
    );
}
