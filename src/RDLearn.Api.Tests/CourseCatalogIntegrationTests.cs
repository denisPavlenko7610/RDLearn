using System.Collections.Concurrent;
using System.Net;
using System.Text;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using RDLearn.Api.Courses;
using Xunit;

namespace RDLearn.Api.Tests;

public sealed class CourseCatalogIntegrationTests
{
	[Fact]
	public async Task CourseEndpoints_UseReplaceableContentSource()
	{
		const string catalogJson = "{\"schemaVersion\":1,\"courses\":[{\"id\":\"test-course\"}]}";
		const string packageJson = "{\"id\":\"test-course\",\"title\":\"Injected course\"}";
		var source = new InMemoryCourseContentSource(catalogJson, packageJson);
		await using var factory = new TestApiFactory(source);
		using var client = factory.CreateClient();

		using var catalogResponse = await client.GetAsync("/api/v1/courses");
		Assert.Equal(HttpStatusCode.OK, catalogResponse.StatusCode);
		Assert.Equal(catalogJson, await catalogResponse.Content.ReadAsStringAsync());

		using var packageResponse = await client.GetAsync("/api/v1/courses/test-course");
		Assert.Equal(HttpStatusCode.OK, packageResponse.StatusCode);
		Assert.Equal(packageJson, await packageResponse.Content.ReadAsStringAsync());
		Assert.Equal(new[] { "catalog", "catalog", "package:test-course" }, source.Requests);
	}

	[Fact]
	public async Task UnknownCourse_ReturnsNotFoundProblemDetails()
	{
		const string catalogJson = "{\"schemaVersion\":1,\"courses\":[]}";
		var source = new InMemoryCourseContentSource(catalogJson, null);
		await using var factory = new TestApiFactory(source);
		using var client = factory.CreateClient();

		using var response = await client.GetAsync("/api/v1/courses/unknown-course");

		await AssertProblemDetails(response, HttpStatusCode.NotFound, "Course not found");
		Assert.Equal(new[] { "catalog" }, source.Requests);
	}

	[Fact]
	public async Task UnavailableCatalog_ReturnsServiceUnavailableProblemDetails()
	{
		var source = new InMemoryCourseContentSource(null, null);
		await using var factory = new TestApiFactory(source);
		using var client = factory.CreateClient();

		using var catalogResponse = await client.GetAsync("/api/v1/courses");
		await AssertProblemDetails(catalogResponse, HttpStatusCode.ServiceUnavailable, "Course catalog is unavailable");

		using var courseResponse = await client.GetAsync("/api/v1/courses/test-course");
		await AssertProblemDetails(courseResponse, HttpStatusCode.ServiceUnavailable, "Course catalog is unavailable");
		Assert.Equal(new[] { "catalog", "catalog" }, source.Requests);
	}

	[Fact]
	public async Task UnavailableCoursePackage_ReturnsServiceUnavailableProblemDetails()
	{
		const string catalogJson = "{\"schemaVersion\":1,\"courses\":[{\"id\":\"test-course\"}]}";
		var source = new InMemoryCourseContentSource(catalogJson, null);
		await using var factory = new TestApiFactory(source);
		using var client = factory.CreateClient();

		using var response = await client.GetAsync("/api/v1/courses/test-course");

		await AssertProblemDetails(response, HttpStatusCode.ServiceUnavailable, "Course package is unavailable");
		Assert.Equal(new[] { "catalog", "package:test-course" }, source.Requests);
	}

	private static async Task AssertProblemDetails(HttpResponseMessage response, HttpStatusCode statusCode, string title)
	{
		Assert.Equal(statusCode, response.StatusCode);
		Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
		using var document = System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync());
		Assert.Equal(title, document.RootElement.GetProperty("title").GetString());
		Assert.Equal((int)statusCode, document.RootElement.GetProperty("status").GetInt32());
	}

	private sealed class TestApiFactory(ICourseContentSource contentSource) : WebApplicationFactory<Program>
	{
		protected override void ConfigureWebHost(IWebHostBuilder builder)
		{
			builder.UseEnvironment("Testing");
			builder.ConfigureServices(services =>
			{
				services.RemoveAll<ICourseContentSource>();
				services.AddSingleton<ICourseContentSource>(contentSource);
			});
		}
	}

	private sealed class InMemoryCourseContentSource(string? catalog, string? package) : ICourseContentSource
	{
		private readonly ConcurrentQueue<string> requests = new();

		public string[] Requests => requests.ToArray();

		public ValueTask<Stream?> OpenCatalogAsync(CancellationToken cancellationToken)
		{
			requests.Enqueue("catalog");
			return ValueTask.FromResult(CreateStream(catalog));
		}

		public ValueTask<Stream?> OpenCoursePackageAsync(string courseId, CancellationToken cancellationToken)
		{
			requests.Enqueue($"package:{courseId}");
			return ValueTask.FromResult(CreateStream(package));
		}

		private static Stream? CreateStream(string? content) =>
			content is null ? null : new MemoryStream(Encoding.UTF8.GetBytes(content));
	}
}