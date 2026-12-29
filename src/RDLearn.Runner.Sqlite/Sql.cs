using System.Globalization;
using System.Runtime.InteropServices.JavaScript;
using System.Text;
using System.Text.Json;

namespace Microsoft.Data.Sqlite;

/// <summary>The way to sql.js, which lives in the same worker: apps/runner/src/workers/sqlite-bridge.ts.</summary>
internal static partial class Sql
{
	/// <summary>One statement of a command: its rows and how many rows it has changed.</summary>
	public sealed record Result(string[] Columns, string?[] Declared, object?[][] Rows, int Changes);

	[JSImport("globalThis.rdlearnSqlite.version")]
	public static partial string Version();

	[JSImport("globalThis.rdlearnSqlite.open")]
	public static partial int Open(string name, bool foreignKeys);

	[JSImport("globalThis.rdlearnSqlite.close")]
	public static partial void Close(int database);

	[JSImport("globalThis.rdlearnSqlite.exists")]
	public static partial bool Exists(string name);

	[JSImport("globalThis.rdlearnSqlite.run")]
	private static partial string Run(int database, string sql, string parameters);

	public static List<Result> Run(int database, string sql, SqliteParameterCollection parameters)
	{
		Dictionary<string, string?> values = [];
		foreach (SqliteParameter parameter in parameters)
		{
			values[parameter.ParameterName] = Write(parameter.Value);
		}

		using JsonDocument answer = JsonDocument.Parse(Run(database, sql, Serialize(values)));
		JsonElement root = answer.RootElement;
		if (root.TryGetProperty("error", out JsonElement error))
		{
			throw SqliteException.From(error.GetString()!, root.GetProperty("code").GetInt32());
		}

		return
		[
			.. root.GetProperty("results").EnumerateArray().Select(result => new Result(
				[.. result.GetProperty("columns").EnumerateArray().Select(name => name.GetString()!)],
				[.. result.GetProperty("declared").EnumerateArray().Select(type => type.GetString())],
				[
					.. result.GetProperty("rows").EnumerateArray()
						.Select(row => row.EnumerateArray().Select(value => Read(value.GetString())).ToArray())
				],
				result.GetProperty("changes").GetInt32()
			))
		];
	}

	private static string Serialize(Dictionary<string, string?> values)
	{
		using MemoryStream stream = new();
		using (Utf8JsonWriter json = new(stream))
		{
			json.WriteStartObject();
			foreach ((string name, string? value) in values)
			{
				json.WriteString(name, value);
			}

			json.WriteEndObject();
		}

		return Encoding.UTF8.GetString(stream.ToArray());
	}

	/// <summary>The first letter is the type, because a number of JavaScript does not tell 5 from 5.0.</summary>
	private static string? Write(object? value) => value switch
	{
		null or DBNull => null,
		string text => "t" + text,
		char letter => "t" + letter,
		bool flag => flag ? "i1" : "i0",
		byte or sbyte or short or ushort or int or uint or long or ulong => "i" + Convert.ToInt64(value, CultureInfo.InvariantCulture),
		Enum => "i" + Convert.ToInt64(value, CultureInfo.InvariantCulture),
		float or double => "r" + Convert.ToDouble(value, CultureInfo.InvariantCulture).ToString("R", CultureInfo.InvariantCulture),
		decimal number => "t" + number.ToString("0.0###########################", CultureInfo.InvariantCulture),
		DateTime moment => "t" + moment.ToString(@"yyyy\-MM\-dd HH\:mm\:ss.FFFFFFF", CultureInfo.InvariantCulture),
		DateTimeOffset moment => "t" + moment.ToString(@"yyyy\-MM\-dd HH\:mm\:ss.FFFFFFFzzz", CultureInfo.InvariantCulture),
		DateOnly date => "t" + date.ToString(@"yyyy\-MM\-dd", CultureInfo.InvariantCulture),
		TimeOnly { Ticks: var ticks } time => "t" + time.ToString(ticks % TimeSpan.TicksPerSecond == 0 ? @"HH\:mm\:ss" : @"HH\:mm\:ss.fffffff", CultureInfo.InvariantCulture),
		TimeSpan span => "t" + span.ToString("c"),
		Guid id => "t" + id.ToString().ToUpperInvariant(),
		byte[] bytes => "b" + Convert.ToBase64String(bytes),
		_ => throw new InvalidOperationException($"No mapping exists from object type {value.GetType()} to a known managed provider native type.")
	};

	private static object? Read(string? value) => value?[0] switch
	{
		null => null,
		'i' => long.Parse(value.AsSpan(1), CultureInfo.InvariantCulture),
		'r' => double.Parse(value.AsSpan(1), CultureInfo.InvariantCulture),
		'b' => Convert.FromBase64String(value[1..]),
		_ => value[1..]
	};
}
