using System.Text.Json;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;

// Usage: ProgramCompiler <programs.json> <output directory> <results.json>, see tools/content/dotnet-programs.mjs.
JsonSerializerOptions json = new(JsonSerializerDefaults.Web);
Input[] programs = JsonSerializer.Deserialize<Input[]>(File.ReadAllText(args[0]), json)!;
string output = Path.GetFullPath(args[1]);

MetadataReference[] references =
[
	.. ((string)AppContext.GetData("TRUSTED_PLATFORM_ASSEMBLIES")!)
		.Split(Path.PathSeparator)
		.Where(file => Path.GetDirectoryName(file) == Path.GetDirectoryName(typeof(object).Assembly.Location))
		.Select(file => MetadataReference.CreateFromFile(file))
];
CSharpParseOptions parseOptions = new(LanguageVersion.Latest);
SyntaxTree languageTypes = CSharpSyntaxTree.ParseText(LanguageSupport.Source, parseOptions);
Output[] results = new Output[programs.Length];

Parallel.For(0, programs.Length, index =>
	{
		Input program = programs[index];
		CSharpCompilation compilation = CSharpCompilation.Create(
			"Program",
			[CSharpSyntaxTree.ParseText(program.Source, parseOptions), languageTypes],
			references,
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
			"""
			{"runtimeOptions":{"tfm":"net10.0","framework":{"name":"Microsoft.NETCore.App","version":"10.0.0"},"configProperties":{"System.Globalization.Invariant":true}}}
			"""
		);
	}
);

File.WriteAllText(args[2], JsonSerializer.Serialize(results, json));

internal record Input(string Source, bool Nullable);

internal record Output(bool Compiled, string[] Errors);
