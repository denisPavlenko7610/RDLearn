using System.Collections;
using System.Data;
using System.Data.Common;
using System.Globalization;

namespace Microsoft.Data.Sqlite;

public class SqliteDataReader : DbDataReader
{
	private readonly SqliteCommand _command;
	private readonly CommandBehavior _behavior;
	private readonly List<Sql.Result> _results;
	private readonly int _changes;
	private int _result = -1, _row = -1;
	private bool _isClosed;

	internal SqliteDataReader(SqliteCommand command, List<Sql.Result> results, CommandBehavior behavior)
	{
		(_command, _behavior) = (command, behavior);
		_changes = results.Any(result => result.Changes >= 0) ? results.Sum(result => Math.Max(0, result.Changes)) : -1;
		_results = results.FindAll(result => result.Columns.Length > 0);
		NextResult();
	}

	private Sql.Result? Result => _result < _results.Count ? _results[_result] : null;
	private object? Cell(int ordinal) => Result?.Rows.ElementAtOrDefault(_row) is { } row
		? row[ordinal]
		: throw new InvalidOperationException("No data exists for the row/column.");

	public override int Depth => 0;
	public override int FieldCount => Result?.Columns.Length ?? 0;
	public override bool HasRows => Result?.Rows.Length > 0;
	public override bool IsClosed => _isClosed;
	public override int RecordsAffected => _changes;
	public override object this[string name] => GetValue(GetOrdinal(name));
	public override object this[int ordinal] => GetValue(ordinal);
	public override IEnumerator GetEnumerator() => new DbEnumerator(this, false);
	public override bool Read() => Result is { } result && ++_row < result.Rows.Length;

	public sealed override bool NextResult()
	{
		_row = -1;
		return ++_result < _results.Count;
	}

	public override void Close()
	{
		if (!_isClosed && _behavior.HasFlag(CommandBehavior.CloseConnection))
		{
			_command.Connection!.Close();
		}

		_isClosed = true;
	}

	protected override void Dispose(bool disposing) => Close();

	public override string GetName(int ordinal) => Result!.Columns[ordinal];

	public override int GetOrdinal(string name)
	{
		string[] columns = Result?.Columns ?? [];
		int index = Array.IndexOf(columns, name);
		index = index < 0 ? Array.FindIndex(columns, column => column.Equals(name, StringComparison.OrdinalIgnoreCase)) : index;
		return index >= 0 ? index : throw new ArgumentOutOfRangeException(nameof(name), name, null);
	}

	public override string GetDataTypeName(int ordinal) => Result!.Declared[ordinal] ?? (_row < 0 ? null : Cell(ordinal)) switch
	{
		string declared when Result!.Declared[ordinal] is not null => declared.Split('(')[0],
		long => "INTEGER",
		double => "REAL",
		string => "TEXT",
		_ => "BLOB"
	};

	public override Type GetFieldType(int ordinal) => GetDataTypeName(ordinal).ToUpperInvariant() switch
	{
		"INTEGER" or "INT" => typeof(long),
		"REAL" => typeof(double),
		"TEXT" => typeof(string),
		_ => typeof(byte[])
	};

	public override bool IsDBNull(int ordinal) => Cell(ordinal) is null;
	public override object GetValue(int ordinal) => Cell(ordinal) ?? DBNull.Value;

	public override int GetValues(object[] values)
	{
		int count = Math.Min(values.Length, FieldCount);
		for (int i = 0; i < count; i++)
		{
			values[i] = GetValue(i);
		}

		return count;
	}

	private object Value(int ordinal) => Cell(ordinal) ?? throw new InvalidOperationException("The data is NULL at ordinal " + ordinal + ". This method can't be called on NULL values. Check using IsDBNull before calling.");
	private string Text(int ordinal) => Convert.ToString(Value(ordinal), CultureInfo.InvariantCulture)!;
	public override bool GetBoolean(int ordinal) => GetInt64(ordinal) != 0;
	public override byte GetByte(int ordinal) => (byte)GetInt64(ordinal);
	public override char GetChar(int ordinal) => Value(ordinal) is string { Length: 1 } text ? text[0] : (char)GetInt64(ordinal);
	public override short GetInt16(int ordinal) => (short)GetInt64(ordinal);
	public override int GetInt32(int ordinal) => (int)GetInt64(ordinal);
	public override float GetFloat(int ordinal) => (float)GetDouble(ordinal);
	public override string GetString(int ordinal) => Text(ordinal);
	public override decimal GetDecimal(int ordinal) => decimal.Parse(Text(ordinal), NumberStyles.Number | NumberStyles.AllowExponent, CultureInfo.InvariantCulture);
	public override Guid GetGuid(int ordinal) => Value(ordinal) is byte[] { Length: 16 } bytes ? new Guid(bytes) : Guid.Parse(Text(ordinal));

	public override long GetInt64(int ordinal) => Value(ordinal) switch
	{
		long number => number,
		double number => (long)number,
		string text => long.TryParse(text, CultureInfo.InvariantCulture, out long number) ? number : 0,
		_ => 0
	};

	public override double GetDouble(int ordinal) => Value(ordinal) switch
	{
		long number => number,
		double number => number,
		string text => double.TryParse(text, CultureInfo.InvariantCulture, out double number) ? number : 0,
		_ => 0
	};

	public override DateTime GetDateTime(int ordinal) => Value(ordinal) switch
	{
		string text => DateTime.Parse(text, CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal),
		object number => DateTime.FromOADate(Convert.ToDouble(number, CultureInfo.InvariantCulture) - 2415018.5)
	};

	public virtual DateTimeOffset GetDateTimeOffset(int ordinal) =>
		DateTimeOffset.Parse(Text(ordinal), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal);

	public virtual TimeSpan GetTimeSpan(int ordinal) => TimeSpan.Parse(Text(ordinal), CultureInfo.InvariantCulture);

	public override T GetFieldValue<T>(int ordinal)
	{
		Type type = Nullable.GetUnderlyingType(typeof(T)) ?? typeof(T);
		if (IsDBNull(ordinal))
		{
			return default(T) is null && typeof(T) != typeof(DBNull) ? default! : (T)(object)DBNull.Value;
		}

		type = type.IsEnum ? type.GetEnumUnderlyingType() : type;
		object value = Type.GetTypeCode(type) switch
		{
			TypeCode.Boolean => GetBoolean(ordinal),
			TypeCode.Char => GetChar(ordinal),
			TypeCode.DateTime => GetDateTime(ordinal),
			TypeCode.Decimal => GetDecimal(ordinal),
			TypeCode.Double or TypeCode.Single => Convert.ChangeType(GetDouble(ordinal), type, CultureInfo.InvariantCulture),
			TypeCode.String => GetString(ordinal),
			>= TypeCode.SByte and <= TypeCode.UInt64 => Convert.ChangeType(GetInt64(ordinal), type, CultureInfo.InvariantCulture),
			_ when type == typeof(DateTimeOffset) => GetDateTimeOffset(ordinal),
			_ when type == typeof(DateOnly) => DateOnly.FromDateTime(GetDateTime(ordinal)),
			_ when type == typeof(TimeOnly) => TimeOnly.Parse(Text(ordinal), CultureInfo.InvariantCulture),
			_ when type == typeof(TimeSpan) => GetTimeSpan(ordinal),
			_ when type == typeof(Guid) => GetGuid(ordinal),
			_ when type == typeof(Stream) => new MemoryStream((byte[])Value(ordinal)),
			_ when type == typeof(TextReader) => new StringReader(Text(ordinal)),
			_ => GetValue(ordinal)
		};
		return typeof(T).IsEnum ? (T)Enum.ToObject(typeof(T), value) : (T)value;
	}

	private static long Copy<T>(T[] from, long offset, T[]? to, int start, int length)
	{
		if (to is null)
		{
			return from.Length;
		}

		int count = (int)Math.Min(length, from.Length - offset);
		Array.Copy(from, offset, to, start, count);
		return count;
	}

	public override long GetBytes(int ordinal, long dataOffset, byte[]? buffer, int bufferOffset, int length) =>
		Copy((byte[])Value(ordinal), dataOffset, buffer, bufferOffset, length);

	public override long GetChars(int ordinal, long dataOffset, char[]? buffer, int bufferOffset, int length) =>
		Copy(Text(ordinal).ToCharArray(), dataOffset, buffer, bufferOffset, length);
}
