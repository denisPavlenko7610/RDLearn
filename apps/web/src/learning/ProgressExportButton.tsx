import {useState} from 'react';
import {Button} from '../components/ui';
import {messages} from '../locales/index.ts';
import {createProgressExport} from '../infrastructure/progress/progress-export';
import {useProgressDatabase} from '../progress-provider';

export function ProgressExportButton() {
    const database = useProgressDatabase();
    const [status, setStatus] = useState<'idle' | 'exporting' | 'downloaded' | 'error'>('idle');

    async function exportProgress() {
        setStatus('exporting');
        try {
            const progress = await createProgressExport(database);
            const blob = new Blob([JSON.stringify(progress, null, 2)], {type: 'application/json;charset=utf-8'});
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `rdlearn-progress-${new Date().toISOString().slice(0, 10)}.json`;
            document.body.append(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 0);
            setStatus('downloaded');
        } catch {
            setStatus('error');
        }
    }

    return (
        <div className="progress-export">
            <Button onClick={exportProgress} disabled={status === 'exporting'}>
                {status === 'exporting' ? messages.progressExport.preparing : messages.progressExport.download}
            </Button>
            {status === 'downloaded' && <p role="status">{messages.progressExport.downloaded}</p>}
            {status === 'error' && <p role="alert">{messages.progressExport.error}</p>}
        </div>
    );
}
