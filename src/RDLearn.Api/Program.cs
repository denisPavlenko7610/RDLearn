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
		api.UseStatusCodePages(status =>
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

// API paths and Vite assets keep their HTTP errors instead of receiving the SPA shell.
app.MapFallbackToFile("{*path:nonfile:regex(^(?!api(?:/|$)|assets(?:/|$)).*$)}", "index.html");

app.Run();

internal sealed record ApiHealthResponse(string Status, string Product, string Runtime);

public partial class Program;