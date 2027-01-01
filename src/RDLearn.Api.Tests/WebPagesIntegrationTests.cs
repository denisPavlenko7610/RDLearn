using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace RDLearn.Api.Tests;

public sealed class WebPagesIntegrationTests : IDisposable
{
	private readonly string webRoot = Directory.CreateTempSubdirectory("rdlearn-web-").FullName;
	private readonly WebApplicationFactory<Program> factory;

	public WebPagesIntegrationTests()
	{
		WritePage("index.html", "shell");
		WritePage("learn/index.html", "catalog");
		WritePage("knowledge/index.html", "knowledge catalog");
		WritePage("learn/test-course/test-lesson/index.html", "lesson text");
		factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder => builder.UseWebRoot(webRoot));
	}

	[Theory]
	[InlineData("/", "shell")]
	[InlineData("/learn", "catalog")]
	[InlineData("/learn/", "catalog")]
	[InlineData("/knowledge", "knowledge catalog")]
	[InlineData("/knowledge/test-article", "shell")]
	[InlineData("/learn/test-course/test-lesson", "lesson text")]
	[InlineData("/learn/test-course/test-lesson/", "lesson text")]
	[InlineData("/playground", "shell")]
	[InlineData("/progress", "shell")]
	[InlineData("/bookmarks", "shell")]
	[InlineData("/review", "shell")]
	[InlineData("/settings", "shell")]
	[InlineData("/settings/", "shell")]
	[InlineData("/projects", "shell")]
	[InlineData("/about", "shell")]
	[InlineData("/privacy", "shell")]
	[InlineData("/licenses", "shell")]
	[InlineData("/whats-new", "shell")]
	public async Task KnownPage_ReturnsItsHtmlWithoutRedirect(string path, string expected)
	{
		using HttpClient client = CreateClient();

		using HttpResponseMessage response = await client.GetAsync(path);

		Assert.Equal(HttpStatusCode.OK, response.StatusCode);
		Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
		Assert.Equal(expected, await response.Content.ReadAsStringAsync());
	}

	[Theory]
	[InlineData("/unknown")]
	[InlineData("/learn/test-course/unknown-lesson")]
	public async Task UnknownPage_ReturnsShellWithNotFoundStatus(string path)
	{
		using HttpClient client = CreateClient();

		using HttpResponseMessage response = await client.GetAsync(path);

		Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
		Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
		Assert.Equal("shell", await response.Content.ReadAsStringAsync());
	}

	[Theory]
	[InlineData("/api/v1/unknown")]
	[InlineData("/assets/unknown.js")]
	[InlineData("/assets/unknown")]
	public async Task UnknownApiPathOrAsset_DoesNotReturnShell(string path)
	{
		using HttpClient client = CreateClient();

		using HttpResponseMessage response = await client.GetAsync(path);

		Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
		Assert.DoesNotContain("shell", await response.Content.ReadAsStringAsync());
	}

	[Theory]
	[InlineData("", HttpStatusCode.NotFound)]
	[InlineData("https://donatello.to/example", HttpStatusCode.OK)]
	public async Task SupportPage_ExistsOnlyWithAnAddress(string url, HttpStatusCode expected)
	{
		WritePage("support.json", $$"""{"url":"{{url}}"}""");
		using HttpClient client = CreateClient();

		using HttpResponseMessage response = await client.GetAsync("/support");

		Assert.Equal(expected, response.StatusCode);
	}

	public void Dispose()
	{
		factory.Dispose();
		Directory.Delete(webRoot, recursive: true);
	}

	private HttpClient CreateClient() =>
		factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

	private void WritePage(string path, string content)
	{
		string file = Path.Combine(webRoot, path);
		Directory.CreateDirectory(Path.GetDirectoryName(file)!);
		File.WriteAllText(file, content);
	}
}
