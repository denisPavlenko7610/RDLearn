import {useState} from 'react';
import {applyTheme, readTheme, saveTheme, toggleTheme} from '../../theme';
import {messages} from '../../locales/index.ts';

export function PracticeTopbar() {
    const [theme, setTheme] = useState(readTheme);

    const handleThemeToggle = () => {
        const nextTheme = toggleTheme(theme);
        setTheme(nextTheme);
        applyTheme(nextTheme);
        saveTheme(nextTheme);
    };

    return (
        <header className="topbar">
            <div className="breadcrumb">
                {messages.practice.breadcrumb} <span>/</span> <strong>{messages.practice.fundamentals}</strong>
            </div>
            <div className="top-actions">
                <span className="version-pill">
                    <i /> .NET 10
                </span>
                <button
                    className="icon-button"
                    aria-label={
                        theme === 'dark'
                            ? messages.practice.enableLightTheme
                            : messages.practice.enableDarkTheme
                    }
                    title={
                        theme === 'dark'
                            ? messages.practice.enableLightTheme
                            : messages.practice.enableDarkTheme
                    }
                    onClick={handleThemeToggle}
                >
                    {theme === 'dark' ? '☼' : '☾'}
                </button>
                <div className="avatar">RD</div>
            </div>
        </header>
    );
}
