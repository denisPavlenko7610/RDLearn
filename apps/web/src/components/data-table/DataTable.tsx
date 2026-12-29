import type {ReactNode} from 'react';
import './data-table.css';

export interface DataRow {
    /** `null` is SQL NULL. */
    cells: (string | null)[];
    /** Rows of one group share a colour. */
    group?: number;
    /** The row leaves the answer at this step. */
    isDropped?: boolean;
}

const groupColors = 6;

/** Rows of a database as a table that scrolls inside its own frame. */
export function DataTable({title, heads, rows}: {title?: string; heads: ReactNode[]; rows: readonly DataRow[]}) {
    return (
        <div className="data-table" tabIndex={0} role="group" aria-label={title}>
            <table>
                {title && <caption>{title}</caption>}
                <thead>
                    <tr>
                        {heads.map((head, index) => (
                            <th key={index} scope="col">
                                {head}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map(({cells, group, isDropped}, index) => (
                        <tr
                            key={index}
                            className={isDropped ? 'is-dropped' : undefined}
                            data-group={group === undefined ? undefined : group % groupColors}
                        >
                            {cells.map((cell, position) => (
                                <td key={position}>{cell === null ? <i>NULL</i> : isDropped ? <s>{cell}</s> : cell}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
