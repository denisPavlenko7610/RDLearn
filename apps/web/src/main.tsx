import React from 'react';
import ReactDOM from 'react-dom/client';
import resolveRoute from './App';
import {AppRouter} from './AppRouter';
import {ProgressDatabase} from './infrastructure/progress/database';
import {openProgressDatabase} from './infrastructure/progress/open-database';
import {applyLook, readLook} from './look';
import {ProgressProvider} from './progress-provider';
import {applyTheme, readTheme} from './theme';
import './index.css';
import './markdown-highlight.css';
import './look.css';

const root = document.getElementById('root');
if (!root) throw new Error('RDLearn root element is missing.');

applyTheme(readTheme());
applyLook(readLook());

const progressDatabase = new ProgressDatabase();
openProgressDatabase(progressDatabase);

ReactDOM.createRoot(root).render(
    <React.StrictMode>
        <ProgressProvider database={progressDatabase}>
            <AppRouter resolveRoute={resolveRoute} />
        </ProgressProvider>
    </React.StrictMode>,
);
