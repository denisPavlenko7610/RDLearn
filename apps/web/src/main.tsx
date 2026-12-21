import React from 'react';
import ReactDOM from 'react-dom/client';
import resolveRoute from './App';
import {AppRouter} from './AppRouter';
import {ProgressDatabase} from './infrastructure/progress/database';
import {ProgressProvider} from './progress-provider';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('RDLearn root element is missing.');

ReactDOM.createRoot(root).render(
    <React.StrictMode>
        <ProgressProvider database={new ProgressDatabase()}>
            <AppRouter resolveRoute={resolveRoute} />
        </ProgressProvider>
    </React.StrictMode>,
);
