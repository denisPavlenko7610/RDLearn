import React from 'react';
import ReactDOM from 'react-dom/client';
import {startAnalytics} from './infrastructure/analytics/analytics';
import resolveRoute from './app/App';
import {AppRouter} from './app/AppRouter';
import {applyByteSkin, readByteSkin} from './appearance/byte-skin';
import {CloudAccountProvider} from './infrastructure/cloud/cloud-provider';
import {CloudAccount} from './infrastructure/cloud/cloud-account';
import {ProgressDatabase} from './infrastructure/progress/database';
import {openProgressDatabase} from './infrastructure/progress/open-database';
import {applyLook, readLook} from './appearance/look';
import {applyMotion, readMotionEnabled} from './appearance/motion';
import {applyNeon, neonSettings, readNeon} from './appearance/neon';
import {ProgressProvider} from './infrastructure/progress/progress-provider';
import {applyTheme, readTheme} from './appearance/theme';
import './styles/index.css';
import './styles/markdown-highlight.css';
import './appearance/look.css';

const root = document.getElementById('root');
if (!root) throw new Error('RDLearn root element is missing.');

applyTheme(readTheme());
applyLook(readLook());
for (const setting of neonSettings) applyNeon(setting, readNeon(setting));
applyByteSkin(readByteSkin());
applyMotion(readMotionEnabled());

const progressDatabase = new ProgressDatabase();
openProgressDatabase(progressDatabase);

function getLocalStorage(): Storage | undefined {
    try {
        return window.localStorage;
    } catch {
        return undefined;
    }
}

const cloudAccount = new CloudAccount(
    progressDatabase,
    () => import('./infrastructure/cloud/firebase-client').then(module => module.createFirebaseClient()),
    getLocalStorage(),
);

ReactDOM.createRoot(root).render(
    <React.StrictMode>
        <ProgressProvider database={progressDatabase}>
            <CloudAccountProvider account={cloudAccount}>
                <AppRouter resolveRoute={resolveRoute}/>
            </CloudAccountProvider>
        </ProgressProvider>
    </React.StrictMode>,
);

// After the first render, so the counter never delays the page.
setTimeout(startAnalytics);
setTimeout(() => {
    void import('./infrastructure/analytics/visits')
        .then(({countVisit}) => countVisit())
        .catch(() => {});
});