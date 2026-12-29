using System.Data;
using System.Data.Common;
using System.Diagnostics.CodeAnalysis;

namespace Microsoft.Data.Sqlite;

public class SqliteConnection(string? connectionString) : DbConnection
{
	private string _connectionString = connectionString ?? "";
	private int _database;
	private ConnectionState _state;

	public SqliteConnection() : this(null)
	{
	}

	[AllowNull]
	public override string ConnectionString
	{
		get => _connectionString;
		set => _connectionString = _state == ConnectionState.Closed
			? value ?? ""
			: throw new InvalidOperationException("ConnectionString can only be set when the connection is closed.");
	}

	public override string Database => "main";
	public override string DataSource => new SqliteConnectionStringBuilder(_connectionString).DataSource;
	public override string ServerVersion => Sql.Version();
	public override ConnectionState State => _state;
	public virtual int DefaultTimeout { get; set; } = 30;
	protected override DbProviderFactory DbProviderFactory => SqliteFactory.Instance;
	internal SqliteTransaction? Transaction { get; set; }

	internal List<Sql.Result> Execute(string sql, SqliteParameterCollection parameters) => Sql.Run(_database, sql, parameters);

	public override void Open()
	{
		if (_state == ConnectionState.Open)
		{
			return;
		}

		SqliteConnectionStringBuilder settings = new(_connectionString);
		bool isPrivate = settings.DataSource is "" or ":memory:" || settings.Mode == SqliteOpenMode.Memory && settings.Cache != SqliteCacheMode.Shared;
		if (!isPrivate && settings.Mode is SqliteOpenMode.ReadOnly or SqliteOpenMode.ReadWrite && !Sql.Exists(settings.DataSource))
		{
			throw SqliteException.From("unable to open database file", 14);
		}

		_database = Sql.Open(isPrivate ? "" : settings.DataSource, settings.ForeignKeys != false);
		_state = ConnectionState.Open;
		OnStateChange(new StateChangeEventArgs(ConnectionState.Closed, ConnectionState.Open));
	}

	public override void Close()
	{
		if (_state == ConnectionState.Closed)
		{
			return;
		}

		Transaction?.Dispose();
		Sql.Close(_database);
		_state = ConnectionState.Closed;
		OnStateChange(new StateChangeEventArgs(ConnectionState.Open, ConnectionState.Closed));
	}

	protected override void Dispose(bool disposing)
	{
		if (disposing)
		{
			Close();
		}

		base.Dispose(disposing);
	}

	public override void ChangeDatabase(string databaseName) => throw new NotSupportedException();

	public new virtual SqliteCommand CreateCommand() => new() { Connection = this, CommandTimeout = DefaultTimeout, Transaction = Transaction };
	protected override DbCommand CreateDbCommand() => CreateCommand();

	public new virtual SqliteTransaction BeginTransaction() => BeginTransaction(IsolationLevel.Unspecified);
	public virtual SqliteTransaction BeginTransaction(bool deferred) => BeginTransaction(IsolationLevel.Unspecified, deferred);
	public new virtual SqliteTransaction BeginTransaction(IsolationLevel isolationLevel) => BeginTransaction(isolationLevel, false);

	public virtual SqliteTransaction BeginTransaction(IsolationLevel isolationLevel, bool deferred)
	{
		if (_state != ConnectionState.Open)
		{
			throw new InvalidOperationException("BeginTransaction can only be called when the connection is open.");
		}

		if (Transaction is not null)
		{
			throw new InvalidOperationException("SqliteConnection does not support nested transactions.");
		}

		return Transaction = new SqliteTransaction(this, isolationLevel);
	}

	protected override DbTransaction BeginDbTransaction(IsolationLevel isolationLevel) => BeginTransaction(isolationLevel);

	public static void ClearAllPools()
	{
	}

	public static void ClearPool(SqliteConnection connection)
	{
	}

	public virtual void EnableExtensions(bool enable = true)
	{
	}

	public virtual void LoadExtension(string file, string? proc = null) => throw new NotSupportedException();

	// Entity Framework Core brings functions for decimal numbers and regular expressions; sql.js gets the same ones in sqlite-bridge.ts.
	public virtual void CreateCollation(string name, Comparison<string>? comparison)
	{
	}

	public virtual void CreateFunction<TResult>(string name, Func<object?[], TResult>? function, bool isDeterministic = false)
	{
	}

	public virtual void CreateFunction<T1, TResult>(string name, Func<T1, TResult>? function, bool isDeterministic = false)
	{
	}

	public virtual void CreateFunction<T1, T2, TResult>(string name, Func<T1, T2, TResult>? function, bool isDeterministic = false)
	{
	}

	public virtual void CreateFunction<T1, T2, T3, TResult>(string name, Func<T1, T2, T3, TResult>? function, bool isDeterministic = false)
	{
	}

	public virtual void CreateAggregate<TAccumulate>(string name, Func<TAccumulate?, object?[], TAccumulate>? function, bool isDeterministic = false)
	{
	}

	public virtual void CreateAggregate<T1, TAccumulate>(string name, Func<TAccumulate?, T1, TAccumulate>? function, bool isDeterministic = false)
	{
	}

	public virtual void CreateAggregate<T1, TAccumulate>(string name, TAccumulate seed, Func<TAccumulate, T1, TAccumulate>? function, bool isDeterministic = false)
	{
	}

	public virtual void CreateAggregate<T1, TAccumulate, TResult>(string name, TAccumulate seed, Func<TAccumulate, T1, TAccumulate>? function, Func<TAccumulate, TResult>? resultSelector, bool isDeterministic = false)
	{
	}
}

public class SqliteTransaction : DbTransaction
{
	private readonly SqliteConnection _connection;
	private bool _isCompleted;

	internal SqliteTransaction(SqliteConnection connection, IsolationLevel isolationLevel)
	{
		_connection = connection;
		IsolationLevel = isolationLevel is IsolationLevel.Unspecified ? IsolationLevel.Serializable : isolationLevel;
		Execute("BEGIN IMMEDIATE;");
	}

	public new virtual SqliteConnection? Connection => _isCompleted ? null : _connection;
	protected override DbConnection? DbConnection => Connection;
	public override IsolationLevel IsolationLevel { get; }
	public override bool SupportsSavepoints => true;

	private void Execute(string sql) => _connection.Execute(sql, new SqliteParameterCollection());

	private void Complete(string sql)
	{
		if (_isCompleted)
		{
			throw new InvalidOperationException("This SqliteTransaction has completed; it is no longer usable.");
		}

		Execute(sql);
		_connection.Transaction = null;
		_isCompleted = true;
	}

	public override void Commit() => Complete("COMMIT;");
	public override void Rollback() => Complete("ROLLBACK;");
	public override void Save(string savepointName) => Execute($"SAVEPOINT {Quote(savepointName)};");
	public override void Rollback(string savepointName) => Execute($"ROLLBACK TO SAVEPOINT {Quote(savepointName)};");
	public override void Release(string savepointName) => Execute($"RELEASE SAVEPOINT {Quote(savepointName)};");
	private static string Quote(string name) => $"\"{name.Replace("\"", "\"\"")}\"";

	protected override void Dispose(bool disposing)
	{
		if (disposing && !_isCompleted)
		{
			Rollback();
		}
	}
}
