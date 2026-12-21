namespace RDLearn.Api.Courses;

public interface ICourseContentSource
{
	ValueTask<Stream?> OpenCatalogAsync(CancellationToken cancellationToken);
	ValueTask<Stream?> OpenCoursePackageAsync(string courseId, CancellationToken cancellationToken);
}