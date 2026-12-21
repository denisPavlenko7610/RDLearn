namespace RDLearn.Api.Courses;

public sealed class WebRootCourseContentSource(IWebHostEnvironment environment) : ICourseContentSource
{
	public ValueTask<Stream?> OpenCatalogAsync(CancellationToken cancellationToken) =>
		ValueTask.FromResult(OpenFile("content/courses.json"));

	public ValueTask<Stream?> OpenCoursePackageAsync(string courseId, CancellationToken cancellationToken) =>
		ValueTask.FromResult(OpenFile($"content/courses/{courseId}.json"));

	private Stream? OpenFile(string path)
	{
		var file = environment.WebRootFileProvider.GetFileInfo(path);
		return file.Exists ? file.CreateReadStream() : null;
	}
}