import {messages} from '../../locales/index.ts';

export interface PracticeSidebarProps {
    ready: boolean;
    startupFailed: boolean;
    isolated: boolean;
}

export function PracticeSidebar({ready, startupFailed, isolated}: PracticeSidebarProps) {
    return (
        <aside className="sidebar">
            <a className="brand" href="/">
                <span className="brand-mark">✦</span>
                <span>
                    RD<span className="brand-accent">Learn</span>
                </span>
            </a>
            <div className="side-label">{messages.practice.workspace}</div>
            <nav aria-label={messages.practice.mainNavigation}>
                {messages.practice.navItems.map((label, index) =>
                    label === messages.practice.learning ? (
                        <a key={label} className="nav-item" href="/learn">
                            <span className="nav-icon" aria-hidden="true">
                                ▤
                            </span>
                            {messages.practice.learning}
                        </a>
                    ) : (
                        <button
                            key={label}
                            disabled={label !== messages.practice.practice}
                            title={
                                label !== messages.practice.practice
                                    ? messages.practice.sectionInDevelopment
                                    : undefined
                            }
                            className={`nav-item ${label === messages.practice.practice ? 'active' : ''}`}
                        >
                            <span className="nav-icon">{['◫', '▤', '⌘', '⌕', '◇'][index]}</span>
                            {label}
                            {label === messages.practice.practice && <span className="nav-dot" />}
                        </button>
                    ),
                )}
            </nav>
            <div className="sidebar-spacer" />
            <div className="runtime-card">
                <div className="runtime-orb">◉</div>
                <div>
                    <strong>
                        {ready
                            ? messages.practice.runnerReady
                            : startupFailed
                              ? messages.practice.startupError
                              : messages.practice.loadingDotnet}
                    </strong>
                    <small>
                        {isolated ? messages.practice.isolatedRuntime : messages.practice.standardRuntime}
                    </small>
                </div>
                <span className={`status-dot ${ready ? 'online' : ''}`} />
            </div>
            <button className="nav-item muted" disabled title={messages.practice.settingsInDevelopment}>
                <span className="nav-icon">⚙</span>
                {messages.practice.settings}
            </button>
            <div className="sidebar-foot">
                {messages.practice.browserLab}
                <br />
                <span>{messages.practice.localExecution}</span>
            </div>
        </aside>
    );
}
