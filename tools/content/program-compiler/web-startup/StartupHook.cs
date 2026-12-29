/// <summary>The name and the method are what .NET looks for in a startup hook.</summary>
internal static class StartupHook
{
	public static void Initialize()
	{
		WebLessons.Attach(Environment.GetEnvironmentVariable("RDLEARN_REQUESTS") ?? "");
	}
}
