import {messages} from '../../../locales/index.ts';
import type {ShellState} from '../computer.ts';
import {runLine} from '../shell.ts';
import {healthOf} from './container.ts';
import {isAnonymous} from './create.ts';
import {showSize} from './docker.ts';
import {sizeOf, type Container} from './model.ts';
import './docker.css';

const text = messages.practice.terminal.docker;

function ContainerCard({state, container, change}: {state: ShellState; container: Container; change?: 'new' | 'gone'}) {
    const {name, imageName, status, code, ports, mounts} = container;
    const health = change === 'gone' ? undefined : healthOf(state, container, runLine);
    return (
        <li data-status={status} data-change={change}>
            <p>
                <span aria-hidden="true">●</span>
                <b>{name}</b>
                <span>
                    {text.status[status]}
                    {status === 'exited' && text.code(code)}
                    {health && `, ${text.health[health]}`}
                </span>
            </p>
            <p>
                <span>{text.from}</span> <code>{imageName}</code>
            </p>
            {ports.map(({host, inside}) => (
                <p key={host}>
                    <span>{text.port}</span>{' '}
                    <code>
                        localhost:{host} → {inside}
                    </code>
                </p>
            ))}
            {mounts.map(({kind, source, target}) => (
                <p key={target}>
                    <span>{kind === 'volume' ? text.volume : text.folder}</span>{' '}
                    <code>
                        {isAnonymous({kind, source, target, readOnly: false})
                            ? text.unnamed
                            : source.replace(state.setup.home, '~')}{' '}
                        → {target}
                    </code>
                </p>
            ))}
        </li>
    );
}

/** What Docker holds now: containers in their networks, images with their weight and volumes. */
export function DockerView({state, before}: {state: ShellState; before?: ShellState}) {
    const {containers, images, volumes, networks} = state.docker;
    const own = [...networks.keys()].slice(3);
    if (!containers.length && !images.size && !volumes.size && !own.length) return null;
    const gone = (before?.docker.containers ?? []).filter(item => containers.every(({id}) => id !== item.id));
    const isNew = ({id}: Container) => before && before.docker.containers.every(item => item.id !== id);
    const groups = ['bridge', ...own]
        .map(network => ({network, items: containers.filter(item => (item.networks[0] ?? 'bridge') === network)}))
        .filter(({network, items}) => items.length > 0 || network !== 'bridge');
    const bySize = [...images]
        .filter(([name]) => !name.startsWith('<none>'))
        .sort(([, a], [, b]) => sizeOf(a) - sizeOf(b));
    return (
        <div className="docker-view">
            {groups.map(({network, items}) => (
                <section key={network} data-own={network !== 'bridge' || undefined}>
                    <h4>{network === 'bridge' ? text.containers : text.network(network)}</h4>
                    {items.length === 0 ? (
                        <p>{text.emptyNetwork}</p>
                    ) : (
                        <ul>
                            {items.map(item => (
                                <ContainerCard
                                    key={item.id}
                                    state={state}
                                    container={item}
                                    change={isNew(item) ? 'new' : undefined}
                                />
                            ))}
                        </ul>
                    )}
                </section>
            ))}
            {gone.length > 0 && (
                <section>
                    <h4>{text.removed}</h4>
                    <ul>
                        {gone.map(item => (
                            <ContainerCard key={item.id} state={state} container={item} change="gone" />
                        ))}
                    </ul>
                </section>
            )}
            {bySize.length > 0 && (
                <section>
                    <h4>{text.images}</h4>
                    <ul className="docker-shelf">
                        {bySize.map(([name, image]) => (
                            <li key={name} data-change={before && !before.docker.images.has(name) ? 'new' : undefined}>
                                <code>{name}</code> <span>{showSize(sizeOf(image))}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {volumes.size > 0 && (
                <section>
                    <h4>{text.volumes}</h4>
                    <ul className="docker-shelf">
                        {[...volumes.keys()].map(name => (
                            <li key={name} data-change={before && !before.docker.volumes.has(name) ? 'new' : undefined}>
                                <code>{/^[0-9a-f]{64}$/.test(name) ? `${name.slice(0, 8)}…` : name}</code>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}
