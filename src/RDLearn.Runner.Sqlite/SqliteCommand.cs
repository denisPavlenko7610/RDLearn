using System.Collections;
using System.Data;
using System.Data.Common;
using System.Diagnostics.CodeAnalysis;

namespace Microsoft.Data.Sqlite;

public class SqliteCommand(string? commandText, SqliteConnection? connection, SqliteTransaction? transaction) : DbCommand
{
	public SqliteCommand() : this(null, null, null)
	{
	}

	public SqliteCommand(string? commandText) : this(commandText, null, null)
	{
	}

	public SqliteCommand(string? commandText, SqliteConnection? connection) : this(commandText, connection, null)
	{
	}

	[AllowNull]
	public override string CommandText { get; set => field = value ?? ""; } = commandText ?? "";

	public override int CommandTimeout { get; set; } = 30;
	public override CommandType CommandType { get; set; } = CommandType.Text;
	public override bool DesignTimeVisible { get; set; }
	public override UpdateRowSource UpdatedRowSource { get; set; }
	public new virtual SqliteConnection? Connection { get; set; } = connection;
	public new virtual SqliteTransaction? Transaction { get; set; } = transaction;
	public new virtual SqliteParameterCollection Parameters { get; } = new();

	protected override DbConnection? DbConnection
	{
		get => Connection;
		set => Connection = (SqliteConnection?)value;
	}

	protected override DbTransaction? DbTransaction
	{
		get => Transaction;
		set => Transaction = (SqliteTransaction?)value;
	}

	protected override DbParameterCollection DbParameterCollection => Parameters;

	private List<Sql.Result> Run()
	{
		if (Connection is not { State: ConnectionState.Open } connection)
		{
			throw new InvalidOperationException("The command can only be executed when its connection is open.");
		}

		return connection.Execute(CommandText, Parameters);
	}

	public override int ExecuteNonQuery()
	{
		using SqliteDataReader reader = ExecuteReader();
		return reader.RecordsAffected;
	}

	public override object? ExecuteScalar()
	{
		using SqliteDataReader reader = ExecuteReader();
		return reader.Read() ? reader.GetValue(0) : null;
	}

	public new virtual SqliteDataReader ExecuteReader() => new(this, Run(), CommandBehavior.Default);
	public new virtual SqliteDataReader ExecuteReader(CommandBehavior behavior) => new(this, Run(), behavior);
	protected override DbDataReader ExecuteDbDataReader(CommandBehavior behavior) => ExecuteReader(behavior);
	public new virtual SqliteParameter CreateParameter() => new();
	protected override DbParameter CreateDbParameter() => CreateParameter();

	public override void Prepare()
	{
	}

	public override void Cancel()
	{
	}
}

public class SqliteParameter : DbParameter
{
	public SqliteParameter()
	{
	}

	public SqliteParameter(string? name, object? value)
	{
		ParameterName = name;
		Value = value;
	}

	public SqliteParameter(string? name, SqliteType type)
	{
		ParameterName = name;
		SqliteType = type;
	}

	public override DbType DbType { get; set; } = DbType.String;
	public virtual SqliteType SqliteType { get; set; } = SqliteType.Text;
	public override ParameterDirection Direction { get; set; } = ParameterDirection.Input;
	public override bool IsNullable { get; set; }

	[AllowNull]
	public override string ParameterName { get; set => field = value ?? ""; } = "";

	public override int Size { get; set; }

	[AllowNull]
	public override string SourceColumn { get; set => field = value ?? ""; } = "";

	public override bool SourceColumnNullMapping { get; set; }
	public override object? Value { get; set; }
	public override void ResetDbType() => DbType = DbType.String;
	public virtual void ResetSqliteType() => SqliteType = SqliteType.Text;
}

public class SqliteParameterCollection : DbParameterCollection
{
	private readonly List<SqliteParameter> _items = [];

	protected internal SqliteParameterCollection()
	{
	}

	public override int Count => _items.Count;
	public override object SyncRoot => ((ICollection)_items).SyncRoot;
	public new virtual SqliteParameter this[int index] { get => _items[index]; set => _items[index] = value; }
	public new virtual SqliteParameter this[string name] { get => _items[Find(name)]; set => _items[Find(name)] = value; }

	private int Find(string name) => IndexOf(name) is >= 0 and var index
		? index
		: throw new ArgumentOutOfRangeException($"A SqliteParameter with ParameterName '{name}' is not contained by this SqliteParameterCollection.");

	public virtual SqliteParameter Add(SqliteParameter value)
	{
		_items.Add(value);
		return value;
	}

	public virtual SqliteParameter Add(string? name, SqliteType type) => Add(new SqliteParameter(name, type));
	public virtual SqliteParameter AddWithValue(string? name, object? value) => Add(new SqliteParameter(name, value));
	public virtual void AddRange(IEnumerable<SqliteParameter> values) => _items.AddRange(values);

	public override int Add(object value)
	{
		_items.Add((SqliteParameter)value);
		return _items.Count - 1;
	}

	public override void AddRange(Array values) => _items.AddRange(values.Cast<SqliteParameter>());
	public override void Clear() => _items.Clear();
	public override bool Contains(object value) => _items.Contains((SqliteParameter)value);
	public override bool Contains(string value) => IndexOf(value) >= 0;
	public override void CopyTo(Array array, int index) => _items.CopyTo((SqliteParameter[])array, index);
	public override IEnumerator GetEnumerator() => _items.GetEnumerator();
	public override int IndexOf(object value) => _items.IndexOf((SqliteParameter)value);
	public override int IndexOf(string parameterName) => _items.FindIndex(item => item.ParameterName == parameterName);
	public override void Insert(int index, object value) => _items.Insert(index, (SqliteParameter)value);
	public override void Remove(object value) => _items.Remove((SqliteParameter)value);
	public override void RemoveAt(int index) => _items.RemoveAt(index);
	public override void RemoveAt(string parameterName) => _items.RemoveAt(Find(parameterName));
	protected override DbParameter GetParameter(int index) => _items[index];
	protected override DbParameter GetParameter(string parameterName) => _items[Find(parameterName)];
	protected override void SetParameter(int index, DbParameter value) => _items[index] = (SqliteParameter)value;
	protected override void SetParameter(string parameterName, DbParameter value) => _items[Find(parameterName)] = (SqliteParameter)value;
}
