import {useState} from 'react';

export type PanelType = 'task' | 'code' | 'result';

export interface UsePanelOptions {
    initialPanel?: PanelType;
}

export interface UsePanelReturn {
    panel: PanelType;
    setPanel: (panel: PanelType) => void;
}

export function usePanel(options: UsePanelOptions = {}): UsePanelReturn {
    const {initialPanel = 'code'} = options;
    const [panel, setPanel] = useState<PanelType>(initialPanel);
    return {panel, setPanel};
}
