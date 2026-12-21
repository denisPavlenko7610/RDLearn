using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddProblemDetails();

string? runnerOrigin = builder.Configuration["VITE_RUNNER_ORIGIN"];
if (!string.IsNullOrEmpty(runnerOrigin) &&
	(!Uri.TryCreate(runnerOrigin, UriKind.Absolute, out var runnerUri) ||
		runnerUri.Scheme is not ("http" or "https") ||
		runnerUri.HostNameType is not (UriHostNameType.Dns or UriHostNameType.IPv4 or UriHostNameType.IPv6) ||
		runnerUri.UserInfo.Length != 0 ||
		runnerUri.GetLeftPart(UriPartial.Authority) != runnerOrigin))
{
	throw new InvalidOperationException(
		"VITE_RUNNER_ORIGIN must be a canonical HTTP(S) origin without a trailing slash."
	);
}

var frameSource = string.IsNullOrEmpty(runnerOrigin) ? "'none'" : runnerOrigin;
var contentSecurityPolicy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
	$"img-src 'self' data:; connect-src 'self'; frame-src {frameSource}; worker-src 'self' blob:; " +
	"object-src 'none'; base-uri 'self'; frame-ancestors 'none'";
var app = builder.Build();

app.Use((context, next) =>
	{
		context.Response.Headers.ContentSecurityPolicy = contentSecurityPolicy;
		context.Response.Headers.XContentTypeOptions = "nosniff";
		context.Response.Headers["Referrer-Policy"] = "no-referrer";
		context.Response.Headers.XFrameOptions = "DENY";
		return next(context);
	}
);

app.UseWhen(
	context => context.Request.Path.StartsWithSegments("/api"),
	api =>
		api.UseExceptionHandler().UseStatusCodePages(status =>
			Results.Problem(statusCode: status.HttpContext.Response.StatusCode).ExecuteAsync(status.HttpContext)
		)
);

app.UseWhen(
	context => !context.Request.Path.StartsWithSegments("/api"),
	web =>
	{
		web.UseDefaultFiles();
		web.UseStaticFiles();
	}
);

app.MapGet(
	"/api/v1/health",
	() => TypedResults.Ok(
		new ApiHealthResponse(
			Status: "ok",
			Product: "RDLearn",
			Runtime: ".NET 10"
		)
	)
);

const string catalogPath = "content/courses.json";
var courses = app.MapGroup("/api/v1/courses");
courses.MapGet("", (IWebHostEnvironment environment) => ReadCatalog(environment, catalogPath));
courses.MapGet("/{id}", async (string id, IWebHostEnvironment environment, CancellationToken cancellationToken) =>
{
	var manifest = environment.WebRootFileProvider.GetFileInfo(catalogPath);
	if (!manifest.Exists)
	{
		return Results.Problem(statusCode: 503, title: "Course catalog is unavailable");
	}

	await using var stream = manifest.CreateReadStream();
	using var document = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
	foreach (var course in document.RootElement.GetProperty("courses").EnumerateArray())
	{
		var courseId = course.GetProperty("id").GetString();
		if (string.Equals(courseId, id, StringComparison.Ordinal))
		{
			return ReadCatalog(environment, $"content/courses/{courseId}.json");
		}
	}

	return Results.Problem(statusCode: 404, title: "Course not found");
});

// API paths and Vite assets keep their HTTP errors instead of receiving the SPA shell.
app.MapFallbackToFile("{*path:nonfile:regex(^(?!api(?:/|$)|assets(?:/|$)).*$)}", "index.html");

app.Run();

static IResult ReadCatalog(IWebHostEnvironment environment, string path)
{
	var file = environment.WebRootFileProvider.GetFileInfo(path);
	return file.Exists
		? Results.Stream(file.CreateReadStream(), "application/json")
		: Results.Problem(statusCode: 503, title: "Course content is unavailable");
}

internal sealed record ApiHealthResponse(string Status, string Product, string Runtime);

public partial class Program;
