import {messages} from '../../locales/index.ts';
import type {ShellState} from './computer.ts';
import type {Repository} from './git/model.ts';
import {drawCommits, listPlaces, type CommitRow} from './git/picture.ts';
import {findRepository} from './git/repository.ts';
import './repository.css';

const text = messages.practice.terminal.repository;
const rowHeight = 40;
const laneWidth = 22;
const xOf = (lane: number) => laneWidth * (lane + 0.5);
const yOf = (row: number) => rowHeight * (row + 0.5);

/** From a commit down to its parent: straight in one lane, bent near the end where lanes meet. */
function lineTo(row: number, lane: number, parent: CommitRow['parents'][number], isFirst: boolean): string {
    const [x, y, toX, toY] = [xOf(lane), yOf(row), xOf(parent.lane), yOf(parent.row)];
    if (x === toX) return `M${x} ${y}V${toY}`;
    const bend = rowHeight * 0.8;
    return isFirst
        ? `M${x} ${y}V${toY - bend}C${x} ${toY - bend / 3} ${toX} ${toY - bend / 1.5} ${toX} ${toY}`
        : `M${x} ${y}C${x} ${y + bend / 1.5} ${toX} ${y + bend / 3} ${toX} ${y + bend}V${toY}`;
}

function CommitGraph({repository, title}: {repository: Repository; title: string}) {
    const {rows, lanes} = drawCommits(repository);
    const height = rowHeight * rows.length;
    return (
        <figure className="repository-graph">
            <figcaption>{title}</figcaption>
            {rows.length === 0 ? (
                <p>{text.empty}</p>
            ) : (
                <div className="repository-rows" style={{'--lanes': `${laneWidth * lanes}px`} as React.CSSProperties}>
                    <svg width={laneWidth * lanes} height={height} aria-hidden="true">
                        {rows.flatMap((row, index) =>
                            row.parents.map((parent, order) => (
                                <path
                                    key={`${row.id}-${order}`}
                                    data-lane={(order ? parent.lane : Math.max(row.lane, parent.lane)) % 5}
                                    data-lost={row.lost || undefined}
                                    d={lineTo(index, row.lane, parent, order === 0)}
                                />
                            )),
                        )}
                        {rows.map((row, index) => (
                            <circle
                                key={row.id}
                                data-lane={row.lane % 5}
                                data-lost={row.lost || undefined}
                                cx={xOf(row.lane)}
                                cy={yOf(index)}
                                r={row.parents.length > 1 ? 5 : 7}
                            />
                        ))}
                    </svg>
                    <ol>
                        {rows.map(row => (
                            <li key={row.id} data-lost={row.lost || undefined}>
                                {row.labels.map(({kind, name}) => (
                                    <span key={kind + name} className="repository-label" data-kind={kind}>
                                        {kind === 'head' && name !== 'HEAD' && <b>HEAD</b>}
                                        {name}
                                    </span>
                                ))}
                                <span className="repository-title">{row.title}</span>
                                <code>{row.id}</code>
                                {row.lost && <span className="repository-lost">{text.lost}</span>}
                            </li>
                        ))}
                    </ol>
                </div>
            )}
        </figure>
    );
}

/** The repository of the open folder: its history, the changes on the way to a commit and the copy on the server. */
export function RepositoryView({state}: {state: ShellState}) {
    const repository = findRepository(state);
    if (!repository) return null;
    const places = listPlaces(state, repository);
    const server = state.git.remotes.get(repository.remotes.get('origin') ?? '');
    return (
        <section className="repository" aria-label={text.label}>
            {places.length > 0 && (
                <dl className="repository-places">
                    {places.map(({place, paths}) => (
                        <div key={place} data-place={place}>
                            <dt>{text.places[place]}</dt>
                            {paths.map(path => (
                                <dd key={path}>{path}</dd>
                            ))}
                        </div>
                    ))}
                </dl>
            )}
            {repository.stash.length > 0 && <p className="repository-stash">{text.stash(repository.stash.length)}</p>}
            <div className="repository-pair">
                <CommitGraph repository={repository} title={server ? text.here : text.history} />
                {server && <CommitGraph repository={server} title={text.server} />}
            </div>
        </section>
    );
}
