using System.Data.Common;

namespace Microsoft.Data.Sqlite;

public enum SqliteOpenMode
{
	ReadWriteCreate,
	ReadWrite,
	ReadOnly,
	Memory
}

public enum SqliteCacheMode
{
	Default,
	Private,
	Shared
}

public enum SqliteType
{
	Integer = 1,
	Real = 2,
	Text = 3,
	Blob = 4
}

public class SqliteException(string? message, int errorCode, int extendedErrorCode) : DbException(message, errorCode)
{
	public SqliteException(string? message, int errorCode) : this(message, errorCode, errorCode)
	{
	}

	public virtual int SqliteErrorCode => ErrorCode;
	public virtual int SqliteExtendedErrorCode => extendedErrorCode;

	internal static SqliteException From(string message, int code) => new($"SQLite Error {code & 255}: '{message}'.", code & 255, code);
}

public sealed class SqliteFactory : DbProviderFactory
{
	public static readonly SqliteFactory Instance = new();

	private SqliteFactory()
	{
	}

	public override DbCommand CreateCommand() => new SqliteCommand();
	public override DbConnection CreateConnection() => new SqliteConnection();
	public override DbConnectionStringBuilder CreateConnectionStringBuilder() => new SqliteConnectionStringBuilder();
	public override DbParameter CreateParameter() => new SqliteParameter();
}

public class SqliteConnectionStringBuilder : DbConnectionStringBuilder
{
	public SqliteConnectionStringBuilder()
	{
	}

	public SqliteConnectionStringBuilder(string? connectionString) => ConnectionString = connectionString;

	private string? Get(params string[] names)
	{
		foreach (string name in names)
		{
			if (TryGetValue(name, out object? value))
			{
				return value.ToString();
			}
		}

		return null;
	}

	public virtual string DataSource { get => Get("Data Source", "DataSource", "Filename") ?? ""; set => this["Data Source"] = value; }
	public virtual SqliteOpenMode Mode { get => Enum.Parse<SqliteOpenMode>(Get("Mode") ?? "ReadWriteCreate", true); set => this["Mode"] = value; }
	public virtual SqliteCacheMode Cache { get => Enum.Parse<SqliteCacheMode>(Get("Cache") ?? "Default", true); set => this["Cache"] = value; }
	public virtual bool? ForeignKeys { get => Get("Foreign Keys") is { } value ? bool.Parse(value) : null; set => this["Foreign Keys"] = value; }
	public virtual bool Pooling { get => bool.Parse(Get("Pooling") ?? "true"); set => this["Pooling"] = value; }
	public virtual int DefaultTimeout { get => int.Parse(Get("Default Timeout", "Command Timeout") ?? "30"); set => this["Default Timeout"] = value; }
	public virtual string Password { get => Get("Password") ?? ""; set => this["Password"] = value; }
}
