using Microsoft.Extensions.FileProviders;

namespace RDLearn.Api.Courses;

public sealed class WebRootCourseContentSource(IWebHostEnvironment environment) : ICourseContentSource
{
	public ValueTask<Stream?> OpenCatalogAsync(CancellationToken cancellationToken) =>
		ValueTask.FromResult(OpenFile("content/courses.json"));

	public ValueTask<Stream?> OpenCoursePackageAsync(string courseId, CancellationToken cancellationToken) =>
		ValueTask.FromResult(OpenFile($"content/courses/{courseId}.json"));

	public ValueTask<Stream?> OpenLessonAsync(string courseId, string lessonId, CancellationToken cancellationToken) =>
		ValueTask.FromResult(OpenFile($"content/lessons/{courseId}/{lessonId}.json"));

	public ValueTask<Stream?> OpenExerciseCatalogAsync(CancellationToken cancellationToken) =>
		ValueTask.FromResult(OpenFile("content/exercises.json"));

	public ValueTask<Stream?> OpenExerciseAsync(string exerciseId, CancellationToken cancellationToken) =>
		ValueTask.FromResult(OpenFile($"content/exercises/{exerciseId}.json"));

	public ValueTask<Stream?> OpenArticleCatalogAsync(CancellationToken cancellationToken) =>
		ValueTask.FromResult(OpenFile("content/articles.json"));

	public ValueTask<Stream?> OpenArticleAsync(string slug, CancellationToken cancellationToken) =>
		ValueTask.FromResult(
			slug.Length > 0 && slug.All(character => char.IsAsciiLetterOrDigit(character) || character == '-')
				? OpenFile($"content/articles/{slug}.json")
				: null
		);

	private Stream? OpenFile(string path)
	{
		IFileInfo file = environment.WebRootFileProvider.GetFileInfo(path);
		return file.Exists ? file.CreateReadStream() : null;
	}
}
