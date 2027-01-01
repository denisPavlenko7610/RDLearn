using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace RDLearn.Api.Tests;

public sealed class ArticleCatalogIntegrationTests
{
	[Fact]
	public async Task ArticleEndpoints_ReturnCatalogAndArticleContent()
	{
		const string catalogJson = "{\"schemaVersion\":1,\"articles\":[{\"slug\":\"visible-article\"}]}";
		const string articleJson = "{\"schemaVersion\":1,\"slug\":\"visible-article\",\"markdown\":\"# Article\"}";
		await using TestApiFactory factory = new TestApiFactory(
			catalogJson,
			("content/articles/visible-article.json", articleJson)
		);
		using HttpClient client = factory.CreateClient();

		using HttpResponseMessage catalogResponse = await client.GetAsync("/api/v1/articles");
		Assert.Equal(HttpStatusCode.OK, catalogResponse.StatusCode);
		Assert.Equal("application/json", catalogResponse.Content.Headers.ContentType?.MediaType);
		Assert.Equal(catalogJson, await catalogResponse.Content.ReadAsStringAsync());

		using HttpResponseMessage articleResponse = await client.GetAsync("/api/v1/articles/visible-article");
		Assert.Equal(HttpStatusCode.OK, articleResponse.StatusCode);
		Assert.Equal(articleJson, await articleResponse.Content.ReadAsStringAsync());
	}

	[Fact]
	public async Task UnknownOrUnlistedArticle_ReturnsNotFoundProblemDetails()
	{
		const string catalogJson = "{\"schemaVersion\":1,\"articles\":[{\"slug\":\"visible-article\"}]}";
		await using TestApiFactory factory = new TestApiFactory(catalogJson);
		using HttpClient client = factory.CreateClient();

		using HttpResponseMessage response = await client.GetAsync("/api/v1/articles/draft-article");

		await AssertProblemDetails(response, HttpStatusCode.NotFound, "Article not found");
	}

	[Fact]
	public async Task MissingArticleCatalog_ReturnsServiceUnavailable()
	{
		await using TestApiFactory factory = new TestApiFactory(null);
		using HttpClient client = factory.CreateClient();

		using HttpResponseMessage catalogResponse = await client.GetAsync("/api/v1/articles");
		await AssertProblemDetails(catalogResponse, HttpStatusCode.ServiceUnavailable, "Article catalog is unavailable");

		using HttpResponseMessage articleResponse = await client.GetAsync("/api/v1/articles/visible-article");
		await AssertProblemDetails(articleResponse, HttpStatusCode.ServiceUnavailable, "Article catalog is unavailable");
	}

	[Fact]
	public async Task MissingArticleContent_ReturnsServiceUnavailable()
	{
		const string catalogJson = "{\"schemaVersion\":1,\"articles\":[{\"slug\":\"visible-article\"}]}";
		await using TestApiFactory factory = new TestApiFactory(catalogJson);
		using HttpClient client = factory.CreateClient();

		using HttpResponseMessage response = await client.GetAsync("/api/v1/articles/visible-article");

		await AssertProblemDetails(response, HttpStatusCode.ServiceUnavailable, "Article content is unavailable");
	}

	private static async Task AssertProblemDetails(HttpResponseMessage response, HttpStatusCode statusCode, string title)
	{
		Assert.Equal(statusCode, response.StatusCode);
		Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
		using System.Text.Json.JsonDocument document = System.Text.Json.JsonDocument.Parse(
			await response.Content.ReadAsStringAsync()
		);
		Assert.Equal(title, document.RootElement.GetProperty("title").GetString());
		Assert.Equal((int)statusCode, document.RootElement.GetProperty("status").GetInt32());
	}

	private sealed class TestApiFactory : WebApplicationFactory<Program>
	{
		private readonly string webRoot = Directory.CreateTempSubdirectory("rdlearn-articles-").FullName;

		public TestApiFactory(string? catalog, params (string Path, string Content)[] articles)
		{
			if (catalog is not null)
			{
				Write("content/articles.json", catalog);
			}

			foreach ((string path, string content) in articles)
			{
				Write(path, content);
			}
		}

		protected override void ConfigureWebHost(IWebHostBuilder builder) =>
			builder.UseEnvironment("Testing").UseWebRoot(webRoot);

		protected override void Dispose(bool disposing)
		{
			base.Dispose(disposing);
			if (disposing && Directory.Exists(webRoot))
			{
				Directory.Delete(webRoot, recursive: true);
			}
		}

		private void Write(string path, string content)
		{
			string file = Path.Combine(webRoot, path.Replace('/', Path.DirectorySeparatorChar));
			Directory.CreateDirectory(Path.GetDirectoryName(file)!);
			File.WriteAllText(file, content);
		}
	}
}