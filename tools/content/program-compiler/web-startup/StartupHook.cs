using System.Reflection;
using System.Runtime.InteropServices;
using System.Runtime.Loader;

/// <summary>The name and the method are what .NET looks for in a startup hook.</summary>
internal static class StartupHook
{
	public static void Initialize()
	{
		string directory = Path.GetDirectoryName(typeof(StartupHook).Assembly.Location)!;
		string system = OperatingSystem.IsWindows() ? "win" : OperatingSystem.IsMacOS() ? "osx" : "linux";
		string platform = $"{system}-{RuntimeInformation.OSArchitecture.ToString().ToLowerInvariant()}";
		// Entity Framework Core and SQLite stay beside this file, because the program itself is one .dll without packages.
		AssemblyLoadContext.Default.Resolving += (context, name) =>
			Find(directory, name.Name + ".dll") is { } file ? context.LoadFromAssemblyPath(file) : null;
		AssemblyLoadContext.Default.ResolvingUnmanagedDll += (_, name) =>
			Find(Path.Combine(directory, "runtimes", platform, "native"), $"{name}.dll", $"lib{name}.so", $"lib{name}.dylib")
				is { } file
				? NativeLibrary.Load(file)
				: 0;
		WebLessons.Attach(Environment.GetEnvironmentVariable("RDLEARN_REQUESTS") ?? "");
	}

	private static string? Find(string directory, params string[] names) =>
		names.Select(name => Path.Combine(directory, name)).FirstOrDefault(File.Exists);
}
