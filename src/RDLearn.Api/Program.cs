using System.Text.Json;
using Microsoft.Extensions.FileProviders;
using RDLearn.Api.Courses;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();
builder.Services.AddSingleton<ICourseContentSource, WebRootCourseContentSource>();
builder.Services.AddScoped<ICourseCatalog, CourseCatalog>();

string? runnerOrigin = builder.Configuration["VITE_RUNNER_ORIGIN"];
if (!string.IsNullOrEmpty(runnerOrigin) &&
	(!Uri.TryCreate(runnerOrigin, UriKind.Absolute, out Uri? runnerUri) ||
		runnerUri.Scheme is not ("http" or "https") ||
		runnerUri.HostNameType is not (UriHostNameType.Dns or UriHostNameType.IPv4 or UriHostNameType.IPv6) ||
		runnerUri.UserInfo.Length != 0 ||
		runnerUri.GetLeftPart(UriPartial.Authority) != runnerOrigin))
{
	throw new InvalidOperationException(
		"VITE_RUNNER_ORIGIN must be a canonical HTTP(S) origin without a trailing slash."
	);
}

// Visit counter (CF-2383); keep in step with apps/web/src/infrastructure/analytics/analytics-config.ts.
string? analyticsSrc = builder.Configuration["VITE_ANALYTICS_SRC"];
string? analyticsId = builder.Configuration["VITE_ANALYTICS_ID"];
string analyticsScript = "";
string analyticsCollect = "";
if (!string.IsNullOrEmpty(analyticsSrc) && !string.IsNullOrEmpty(analyticsId))
{
	if (!Uri.TryCreate(analyticsSrc, UriKind.Absolute, out Uri? analyticsUri) ||
		analyticsUri.Scheme != Uri.UriSchemeHttps ||
		analyticsUri.AbsoluteUri != analyticsSrc ||
		analyticsSrc.IndexOfAny([';', ',', '?', '#', '@']) >= 0)
	{
		throw new InvalidOperationException("VITE_ANALYTICS_SRC must be a canonical HTTPS script address.");
	}

	string analyticsOrigin = analyticsUri.GetLeftPart(UriPartial.Authority);
	string analyticsHost = analyticsOrigin == "https://cloud.umami.is" ? "https://gateway.umami.is" : analyticsOrigin;
	analyticsScript = $" {analyticsSrc}";
	analyticsCollect = $" {analyticsHost}/api/send";
}

// Google sign-in and the cloud copy of the progress (ADR-010); keep in step with tools/deployment/vite-headers.ts.
const string FirebaseFrame = "https://rdlearn-f57a1.firebaseapp.com";
const string FirebaseConnections = "https://identitytoolkit.googleapis.com https://securetoken.googleapis.com " +
	"https://firestore.googleapis.com";
string frameSource = string.IsNullOrEmpty(runnerOrigin) ? FirebaseFrame : $"{runnerOrigin} {FirebaseFrame}";
string contentSecurityPolicy = $"default-src 'self'; script-src 'self' https://apis.google.com{analyticsScript}; " +
	"style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; " +
	$"connect-src 'self' {FirebaseConnections}{analyticsCollect}; frame-src {frameSource}; worker-src 'self' blob:; " +
	"object-src 'none'; base-uri 'self'; frame-ancestors 'none'";
WebApplication app = builder.Build();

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
		web.UseDefaultFiles(new DefaultFilesOptions { RedirectToAppendTrailingSlash = false });
		web.UseStaticFiles();
	}
);

// Static files skip requests that already have an endpoint, so generated pages must be served before routing.
app.UseRouting();

app.MapOpenApi();

app.MapGet(
	"/api/v1/health",
	() => TypedResults.Ok(
		new ApiHealthResponse(
			Status: "ok",
			Product: "RDLearn",
			Runtime: ".NET 11"
		)
	)
);

RouteGroupBuilder courses = app.MapGroup("/api/v1/courses");
courses.MapGet(
	"",
	async (ICourseCatalog catalog, CancellationToken cancellationToken) =>
		MapContentResult(await catalog.GetCatalogAsync(cancellationToken))
);

courses.MapGet(
	"/{id}",
	async (string id, ICourseCatalog catalog, CancellationToken cancellationToken) =>
		MapContentResult(await catalog.GetCoursePackageAsync(id, cancellationToken))
);

RouteGroupBuilder lessons = app.MapGroup("/api/v1/lessons");
lessons.MapGet(
	"/{courseId}/{lessonId}",
	async (string courseId, string lessonId, ICourseCatalog catalog, CancellationToken cancellationToken) =>
		MapContentResult(await catalog.GetLessonAsync(courseId, lessonId, cancellationToken))
);

RouteGroupBuilder exercises = app.MapGroup("/api/v1/exercises");
exercises.MapGet(
	"",
	async (ICourseCatalog catalog, CancellationToken cancellationToken) =>
		MapContentResult(await catalog.GetExerciseCatalogAsync(cancellationToken))
);
exercises.MapGet(
	"/{id}",
	async (string id, ICourseCatalog catalog, CancellationToken cancellationToken) =>
		MapContentResult(await catalog.GetExerciseAsync(id, cancellationToken))
);

RouteGroupBuilder articles = app.MapGroup("/api/v1/articles");
articles.MapGet(
	"",
	async (ICourseCatalog catalog, CancellationToken cancellationToken) =>
		MapContentResult(await catalog.GetArticleCatalogAsync(cancellationToken))
);
articles.MapGet(
	"/{slug}",
	async (string slug, ICourseCatalog catalog, CancellationToken cancellationToken) =>
		MapContentResult(await catalog.GetArticleAsync(slug, cancellationToken))
);

// These pages have no generated HTML of their own.
foreach (string clientRoute in new[]
	{ "/start", "/practice", "/playground", "/progress", "/bookmarks", "/review", "/settings", "/projects", "/search", "/knowledge", "/knowledge/{slug}", "/about", "/privacy", "/licenses", "/whats-new" })
{
	app.MapFallbackToFile(clientRoute, "index.html");
}

// /support exists only when the build carries a Donatello address.
IFileInfo support = app.Environment.WebRootFileProvider.GetFileInfo("support.json");
if (support.Exists)
{
	using Stream stream = support.CreateReadStream();
	using JsonDocument document = JsonDocument.Parse(stream);
	if (!string.IsNullOrEmpty(document.RootElement.GetProperty("url").GetString()))
	{
		app.MapFallbackToFile("/support", "index.html");
	}
}

app.MapFallbackToFile("/practice/{exercise}", "index.html");
app.MapFallbackToFile("/check/{course}/{module}", "index.html");

// Unknown pages get the SPA shell with a 404; API paths and Vite assets keep their plain HTTP errors.
app.MapFallback(
	"{*path:nonfile:regex(^(?!api(?:/|$)|assets(?:/|$)).*$)}",
	async (HttpContext context, IWebHostEnvironment environment) =>
	{
		context.Response.StatusCode = StatusCodes.Status404NotFound;
		IFileInfo shell = environment.WebRootFileProvider.GetFileInfo("index.html");
		if (shell.Exists)
		{
			context.Response.ContentType = "text/html";
			await context.Response.SendFileAsync(shell, context.RequestAborted);
		}
	}
).WithMetadata(new HttpMethodMetadata([HttpMethods.Get, HttpMethods.Head]));

app.Run();

static IResult MapContentResult(CourseContentResult result)
{
	if (result.Content is not null)
	{
		return Results.Stream(result.Content, "application/json");
	}

	(int statusCode, string title) = result.Error switch
	{
		CourseContentError.CatalogUnavailable =>
			(StatusCodes.Status503ServiceUnavailable, "Course catalog is unavailable"),
		CourseContentError.CourseNotFound => (StatusCodes.Status404NotFound, "Course not found"),
		CourseContentError.PackageUnavailable =>
			(StatusCodes.Status503ServiceUnavailable, "Course package is unavailable"),
		CourseContentError.LessonNotFound => (StatusCodes.Status404NotFound, "Lesson not found"),
		CourseContentError.ExerciseCatalogUnavailable =>
			(StatusCodes.Status503ServiceUnavailable, "Exercise catalog is unavailable"),
		CourseContentError.ExerciseNotFound => (StatusCodes.Status404NotFound, "Exercise not found"),
		CourseContentError.ArticleCatalogUnavailable =>
			(StatusCodes.Status503ServiceUnavailable, "Article catalog is unavailable"),
		CourseContentError.ArticleNotFound => (StatusCodes.Status404NotFound, "Article not found"),
		CourseContentError.ArticleUnavailable =>
			(StatusCodes.Status503ServiceUnavailable, "Article content is unavailable"),
		_ => throw new InvalidOperationException("Course content result has no content or error.")
	};

	return Results.Problem(statusCode: statusCode, title: title);
}

internal sealed record ApiHealthResponse(string Status, string Product, string Runtime);

public partial class Program;
