import {useState, type ReactNode} from 'react';
import {Button} from '../../../components/ui';
import {messages} from '../../../locales/index.ts';
import {newLines} from './project-files.ts';
import './project-file.css';

/** One file of the portfolio project: where it lives, what is new in it and a way to take it into the editor. */
export function ProjectFile({
    path,
    source,
    marks,
    children,
}: {
    path: string;
    source: string;
    marks?: string;
    children: ReactNode;
}) {
    const text = messages.lesson.projectFile;
    const [copied, setCopied] = useState(false);
    const slash = path.lastIndexOf('/') + 1;

    async function copy() {
        try {
            await navigator.clipboard.writeText(marks ? newLines(source, marks) : source);
            setCopied(true);
        } catch {
            setCopied(false);
        }
    }

    return (
        <figure className="project-file">
            <figcaption>
                <span className="project-file-kind">{marks ? text.changed : text.added}</span>
                <code>
                    {path.slice(0, slash)}
                    <strong>{path.slice(slash)}</strong>
                </code>
                <Button onClick={copy}>{copied ? text.copied : text.copy}</Button>
            </figcaption>
            <div className="project-file-code">
                <div className="project-file-lines">
                    {marks && (
                        <div className="project-file-marks" aria-hidden="true">
                            {[...marks].map((mark, index) => (
                                <span key={index} data-mark={mark}>
                                    {mark}
                                </span>
                            ))}
                        </div>
                    )}
                    <pre>{children}</pre>
                </div>
            </div>
        </figure>
    );
}
