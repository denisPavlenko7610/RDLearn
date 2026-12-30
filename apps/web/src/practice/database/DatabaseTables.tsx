import {DataTable} from '../../components/data-table/DataTable';
import {messages} from '../../locales/index.ts';
import {readTables, type Column} from './read-tables.ts';
import './database-tables.css';

function ColumnHead({column}: {column: Column}) {
    const text = messages.practice.database;
    return (
        <>
            {column.name}
            {column.isKey && <small>{text.key}</small>}
            {column.target && <small aria-label={text.target(column.target)}>→ {column.target}</small>}
        </>
    );
}

/** The tables a query works with. A learner needs the names of the columns, not the commands that made them. */
export function DatabaseTables({source, title}: {source: string; title: string}) {
    const tables = readTables(source);
    const commands = <pre>{source.trim()}</pre>;
    return (
        <details className="database-tables" open={tables !== null}>
            <summary>{title}</summary>
            {tables ? (
                <>
                    <div className="database-tables-list">
                        {tables.map(({name, columns, rows, filled}) => (
                            <DataTable
                                key={name}
                                title={filled ? `${name}: ${messages.practice.database.filled(filled)}` : name}
                                heads={columns.map(column => (
                                    <ColumnHead key={column.name} column={column} />
                                ))}
                                rows={rows.map(cells => ({cells}))}
                            />
                        ))}
                    </div>
                    <details>
                        <summary>{messages.practice.database.commands}</summary>
                        {commands}
                    </details>
                </>
            ) : (
                commands
            )}
        </details>
    );
}
