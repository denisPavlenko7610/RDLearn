import {messages} from '../../locales/index.ts';
import type {HostRow} from './terminal.ts';

/** Computers of the network with their addresses and ports, and the requests that the last command sent. */
export function NetworkView({hosts, failed}: {hosts: HostRow[]; failed: boolean}) {
    const text = messages.lesson.visual;
    return (
        <ul className="network-view" aria-label={text.network}>
            {hosts.map(({name, address, ports, isAsked, requests}) => (
                <li key={name} data-asked={isAsked || undefined} data-failed={(isAsked && failed) || undefined}>
                    <span aria-hidden="true">{name === 'localhost' ? '💻' : '🖥️'}</span>
                    <b>{name}</b>
                    <code>{address}</code>
                    <span className="network-view-ports">
                        {ports.map(({port, secure}) => (
                            <code key={port}>
                                {secure && <span aria-hidden="true">🔒</span>}:{port}
                            </code>
                        ))}
                    </span>
                    {requests.map(({method, path, status}, place) => (
                        <p key={place}>
                            <code>
                                → {method} {path}
                            </code>
                            <code data-kind={String(status)[0]}>{failed ? '✕' : `← ${status}`}</code>
                        </p>
                    ))}
                </li>
            ))}
        </ul>
    );
}
