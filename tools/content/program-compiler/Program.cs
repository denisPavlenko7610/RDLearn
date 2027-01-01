using System.Text.Json;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;

// Usage: ProgramCompiler <programs.json> <output directory> <results.json>, see tools/content/dotnet-programs.mjs.
JsonSerializerOptions json = new(JsonSerializerDefaults.Web);
Input[] programs = JsonSerializer.Deserialize<Input[]>(File.ReadAllText(args[0]), json)!;
string output = Path.GetFullPath(args[1]);

string runtime = Path.GetDirectoryName(typeof(object).Assembly.Location)!;
string web = Path.Combine(runtime, "..", "..", "Microsoft.AspNetCore.App", Path.GetFileName(runtime));
string[] platform = ((string)AppContext.GetData("TRUSTED_PLATFORM_ASSEMBLIES")!).Split(Path.PathSeparator);
MetadataReference[] references =
[
	.. platform.Where(file => Path.GetDirectoryName(file) == runtime).Select(file => MetadataReference.CreateFromFile(file))
];
MetadataReference[] webReferences =
[
	.. references,
	.. platform
		.Where(file => Path.GetDirectoryName(file) == Path.GetFullPath(web) || IsDatabase(Path.GetFileName(file)))
		.Select(file => MetadataReference.CreateFromFile(file))
];
CSharpParseOptions parseOptions = new(LanguageVersion.Latest);
// Node reads the redirected streams as UTF-8 even when Windows defaults to an OEM code page.
SyntaxTree consoleEncoding = CSharpSyntaxTree.ParseText("""
    internal static class LessonConsoleEncoding
    {
        [global::System.Runtime.CompilerServices.ModuleInitializer]
        internal static void Initialize() =>
            global::System.Console.OutputEncoding = new global::System.Text.UTF8Encoding(false);
    }
    """, parseOptions);
Output[] results = new Output[programs.Length];

ParallelOptions options = new() { MaxDegreeOfParallelism = args.Length > 3 ? int.Parse(args[3]) : -1 };
Parallel.For(0, programs.Length, options, index =>
	{
		Input program = programs[index];
		CSharpCompilation compilation = CSharpCompilation.Create(
			"Program",
			[CSharpSyntaxTree.ParseText(program.Source, parseOptions), consoleEncoding],
			program.Web ? webReferences : references,
			new CSharpCompilationOptions(
				OutputKind.ConsoleApplication,
				concurrentBuild: false,
				nullableContextOptions: program.Nullable ? NullableContextOptions.Enable : NullableContextOptions.Disable
			)
		);
		string directory = Path.Combine(output, index.ToString());
		Directory.CreateDirectory(directory);
		var emit = compilation.Emit(Path.Combine(directory, "Program.dll"));
		results[index] = new Output(
			emit.Success,
			[.. emit.Diagnostics.Where(item => item.Severity == DiagnosticSeverity.Error).Select(item => item.ToString())]
		);
		File.WriteAllText(
			Path.Combine(directory, "Program.runtimeconfig.json"),
			JsonSerializer.Serialize(new
				{
					runtimeOptions = new
					{
						tfm = "net11.0",
						framework = new { name = program.Web ? "Microsoft.AspNetCore.App" : "Microsoft.NETCore.App", version = "11.0.0" },
						configProperties = new Dictionary<string, bool> { ["System.Globalization.Invariant"] = true }
					}
				}
			)
		);
	}
);

File.WriteAllText(args[2], JsonSerializer.Serialize(results, json));

static bool IsDatabase(string file) => file.StartsWith("Microsoft.EntityFrameworkCore") || file == "Microsoft.Data.Sqlite.dll";

internal record Input(string Source, bool Nullable, bool Web);

internal record Output(bool Compiled, string[] Errors);
