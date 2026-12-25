import React from 'react';
import ReactDOM from 'react-dom/client';
import {startAnalytics} from './analytics';
import resolveRoute from './App';
import {AppRouter} from './AppRouter';
import {applyByteSkin, readByteSkin} from './byte-skin';
import {CloudAccountProvider} from './cloud-provider';
import {CloudAccount} from './infrastructure/cloud/cloud-account';
import {ProgressDatabase} from './infrastructure/progress/database';
import {openProgressDatabase} from './infrastructure/progress/open-database';
import {applyLook, readLook} from './look';
import {applyMotion, readMotionEnabled} from './motion';
import {applyNeon, neonSettings, readNeon} from './neon';
import {ProgressProvider} from './progress-provider';
import {applyTheme, readTheme} from './theme';
import './index.css';
import './markdown-highlight.css';
import './look.css';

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
                <AppRouter resolveRoute={resolveRoute} />
            </CloudAccountProvider>
        </ProgressProvider>
    </React.StrictMode>,
);

// After the first render, so the counter never delays the page.
setTimeout(startAnalytics);
