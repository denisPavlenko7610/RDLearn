import './unlock-ribbon.css';

/** The red corner band of an Unlock button: opening ahead of the order costs nothing. */
export function UnlockRibbon() {
    return (
        <span className="unlock-ribbon" aria-hidden="true">
            Free
        </span>
    );
}
