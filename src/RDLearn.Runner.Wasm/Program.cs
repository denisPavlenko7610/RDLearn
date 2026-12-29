using System.Globalization;
using System.Reflection;
using System.Reflection.Metadata;
using System.Runtime.InteropServices.JavaScript;
using System.Text;
using System.Text.Json;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;

[assembly: System.Runtime.Versioning.SupportedOSPlatform("browser")]

CultureInfo.DefaultThreadCurrentCulture = CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
CultureInfo.DefaultThreadCurrentUICulture = CultureInfo.CurrentUICulture = CultureInfo.InvariantCulture;

/// <summary>Called from apps/runner/src/workers/dotnet-runtime.ts.</summary>
public static partial class Runner
{
	/// <summary>What the learner may use: LearnerReference in the project file.</summary>
	private static string[] _referenceNames = ReadNames("LearnerReferences");

	private static string[] ReadNames(string key) => typeof(Runner).Assembly.GetCustomAttributes<AssemblyMetadataAttribute>()
		.Single(attribute => attribute.Key == key).Value!.Split(',');

	private static readonly CSharpCompilationOptions Options = new(
		OutputKind.ConsoleApplication, concurrentBuild: false, optimizationLevel: OptimizationLevel.Debug
	);

	private static readonly CSharpParseOptions ParseOptions = new(LanguageVersion.Latest);
	private static readonly SyntaxTree LanguageTypes = CSharpSyntaxTree.ParseText(LanguageSupport.Source, ParseOptions);
	private static MetadataReference[]? _references;
	private static int _runs;
	private static (string? Source, CSharpCompilation? Compilation) _last;

	private static unsafe MetadataReference Reference(string name)
	{
		Assembly assembly = Assembly.Load(name);
		if (!assembly.TryGetRawMetadata(out byte* blob, out int length))
		{
			throw new InvalidOperationException($"No metadata for {name}.");
		}

		return AssemblyMetadata.Create(ModuleMetadata.CreateFromMetadata((nint)blob, length)).GetReference();
	}

	/// <summary>The worker asks for the errors first and then runs the same code, so the last compilation is kept.</summary>
	private static CSharpCompilation Compile(string source)
	{
		if (_last.Source != source)
		{
			_last = (source, CSharpCompilation.Create(
				$"Program{_runs++}",
				[CSharpSyntaxTree.ParseText(source, ParseOptions), LanguageTypes],
				_references ??= [.. _referenceNames.Select(Reference)],
				Options
			));
		}

		return _last.Compilation!;
	}

	private static void WriteDiagnostics(Utf8JsonWriter json, IEnumerable<Diagnostic> diagnostics)
	{
		json.WriteStartArray("diagnostics");
		foreach (Diagnostic diagnostic in diagnostics)
		{
			json.WriteStartObject();
			json.WriteString("id", diagnostic.Id);
			json.WriteString("message", diagnostic.GetMessage(CultureInfo.InvariantCulture));
			json.WriteString("severity", diagnostic.Severity.ToString());
			json.WriteStartObject("location");
			json.WriteNumber("start", diagnostic.Location.SourceSpan.Start);
			json.WriteNumber("end", diagnostic.Location.SourceSpan.End);
			json.WriteEndObject();
			json.WriteEndObject();
		}

		json.WriteEndArray();
	}

	private static string Json(Action<Utf8JsonWriter> write)
	{
		using MemoryStream stream = new();
		using (Utf8JsonWriter json = new(stream))
		{
			json.WriteStartObject();
			write(json);
			json.WriteEndObject();
		}

		return Encoding.UTF8.GetString(stream.ToArray());
	}

#if WEB
	/// <summary>The worker has downloaded Entity Framework Core: programs may use it from now on.</summary>
	[JSExport]
	internal static void AddDatabase()
	{
		_referenceNames = [.. _referenceNames, .. ReadNames("DatabaseReferences")];
		(_references, _last) = (null, default);
	}

#endif
	[JSExport]
	internal static string Diagnose(string source) => Json(json => WriteDiagnostics(json, Compile(source).GetDiagnostics()));

	/// <summary>Only the edition for ASP.NET Core sends the requests; see Web/WebLessons.cs.</summary>
	[JSExport]
	internal static async Task<string> Run(string source, string requests)
	{
		using MemoryStream image = new();
		var emit = Compile(source).Emit(image);
		if (!emit.Success)
		{
			return Json(json =>
				{
					json.WriteBoolean("success", false);
					WriteDiagnostics(json, emit.Diagnostics);
				}
			);
		}

		TextWriter output = Console.Out, error = Console.Error;
		using StringWriter stdout = new() { NewLine = "\n" }, stderr = new() { NewLine = "\n" };
		Console.SetOut(stdout);
		Console.SetError(stderr);
		try
		{
			MethodInfo entry = Assembly.Load(image.ToArray()).EntryPoint!;
#if WEB
			await WebLessons.Run(entry.DeclaringType!.Assembly, () => Start(entry), requests);
#else
			await Start(entry);
#endif
		}
		catch (Exception exception)
		{
			stderr.Write(exception);
		}
		finally
		{
			Console.SetOut(output);
			Console.SetError(error);
		}

		return Json(json =>
			{
				json.WriteBoolean("success", true);
				json.WriteString("stdOut", stdout.ToString());
				json.WriteString("stdErr", stderr.ToString());
				WriteDiagnostics(json, []);
			}
		);
	}

	private static async Task Start(MethodInfo entry)
	{
		// The compiler wraps an async Main in one that blocks, and the browser has a single thread: await the original.
		MethodInfo main = entry;
		if (entry.Name.StartsWith('<') && entry.ReturnType == typeof(void) || entry.ReturnType == typeof(int))
		{
			main = entry.DeclaringType!
				.GetMethods(BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic)
				.FirstOrDefault(method => method.Name is "Main" or "<Main>$" && method != entry &&
					typeof(Task).IsAssignableFrom(method.ReturnType)) ?? entry;
		}

		object?[] arguments = main.GetParameters().Length == 0 ? [] : [Array.Empty<string>()];
		if (main.Invoke(null, arguments) is Task task)
		{
			await task;
		}
	}
}
