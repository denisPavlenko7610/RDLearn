var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapGet("/api/v1/health", () => TypedResults.Ok(new ApiHealthResponse(
    Status: "ok",
    Product: "RDLearn",
    Runtime: ".NET 10")));

app.MapFallbackToFile("index.html");

app.Run();

internal sealed record ApiHealthResponse(string Status, string Product, string Runtime);

public partial class Program;
