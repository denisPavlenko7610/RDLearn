import {useEffect, useId, useRef, useState, type ReactNode} from 'react';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';

/** Actions that are needed rarely and must not compete with the main one. */
export function MoreMenu({children}: {children: ReactNode}) {
    const [open, setOpen] = useState(false);
    const panelId = useId();
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || event.defaultPrevented) return;
            setOpen(false);
            // A pressed item can disable itself for a moment, and Safari does not focus buttons: both leave the body focused.
            const focused = document.activeElement;
            if (!focused || focused === document.body || root.current?.contains(focused)) {
                root.current?.querySelector('button')?.focus();
            }
        };
        const closeOutside = (event: Event) => {
            if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
        };
        document.addEventListener('keydown', closeOnEscape);
        document.addEventListener('pointerdown', closeOutside);
        document.addEventListener('focusin', closeOutside);
        return () => {
            document.removeEventListener('keydown', closeOnEscape);
            document.removeEventListener('pointerdown', closeOutside);
            document.removeEventListener('focusin', closeOutside);
        };
    }, [open]);

    return (
        <div className="more-menu" ref={root}>
            <Button aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>
                {messages.practice.more}
            </Button>
            <div id={panelId} className="more-menu-panel" hidden={!open}>
                {children}
            </div>
        </div>
    );
}
