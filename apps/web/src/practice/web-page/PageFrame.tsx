import {useEffect, useRef, useState} from 'react';
import {pageSandbox} from './page-sandbox.ts';
import './web-page.css';

const minHeight = 64;
const maxHeight = 560;
/** The page is drawn again once the typing pauses. */
const redrawDelay = 300;

/** Links to other pages would replace the learner's page with an error of the browser. */
function keepLinksInside(page: Document) {
    for (const link of page.querySelectorAll<HTMLAnchorElement>('a[href]:not([href^="#"])')) link.target = '_blank';
}

/** Shows an HTML page with its styles. Its scripts do not run. */
export function PageFrame({source, title, width}: {source: string; title: string; width?: number}) {
    const ref = useRef<HTMLIFrameElement>(null);
    const [shown, setShown] = useState(source);
    const [height, setHeight] = useState(minHeight);

    useEffect(() => {
        if (source === shown) return;
        const timer = setTimeout(() => setShown(source), redrawDelay);
        return () => clearTimeout(timer);
    }, [source, shown]);

    const measure = () => {
        const page = ref.current?.contentDocument;
        if (!page?.body) return;
        // The height of the frame itself must not count as the height of a short page.
        const content = Math.max(page.body.scrollHeight, page.documentElement.getBoundingClientRect().height);
        setHeight(Math.min(Math.max(Math.ceil(content), minHeight), maxHeight));
    };

    useEffect(() => {
        const frame = ref.current;
        if (!frame) return;
        const observer = new ResizeObserver(measure);
        observer.observe(frame);
        return () => observer.disconnect();
    }, []);

    return (
        <div className="page-frame">
            <iframe
                ref={ref}
                title={title}
                sandbox={pageSandbox}
                srcDoc={shown}
                style={{height, width: width === undefined ? '100%' : `${width}px`}}
                onLoad={() => {
                    const page = ref.current?.contentDocument;
                    if (page) keepLinksInside(page);
                    measure();
                }}
            />
        </div>
    );
}
